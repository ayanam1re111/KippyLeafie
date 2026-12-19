import json
import re
import uuid
from collections import Counter
from datetime import UTC, date, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import (
    ReportInsight,
    ReportMetrics,
    ReportResponse,
    ReportSnapshotInfo,
    ReportSourceRef,
    ReportTagCount,
    ReportTimelinePoint,
)
from app.db.models import Book, Fragment, ReadingLog, ReportSnapshot
from app.services import llm

router = APIRouter(prefix="/reports", tags=["reports"])

PeriodType = Literal["month", "year"]


def _invalid_period() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        detail={
            "code": "INVALID_PERIOD",
            "message": "Period must be month (YYYY-MM) or year (YYYY)",
        },
    )


def _parse_period(period: PeriodType, value: str | None) -> tuple[str, date, date]:
    now = datetime.now(UTC)
    raw = value or (now.strftime("%Y-%m") if period == "month" else now.strftime("%Y"))

    if period == "month":
        if not re.fullmatch(r"\d{4}-\d{2}", raw):
            raise _invalid_period()
        try:
            start = datetime.strptime(raw, "%Y-%m").date()
        except ValueError as exc:
            raise _invalid_period() from exc
        year = start.year + (1 if start.month == 12 else 0)
        month = 1 if start.month == 12 else start.month + 1
        end = date(year, month, 1)
        key = raw
    else:
        if not re.fullmatch(r"\d{4}", raw):
            raise _invalid_period()
        try:
            start = datetime.strptime(raw, "%Y").date()
        except ValueError as exc:
            raise _invalid_period() from exc
        end = date(start.year + 1, 1, 1)
        key = raw
    return key, start, end


def _start_dt(value: date) -> datetime:
    return datetime(value.year, value.month, value.day, tzinfo=UTC)


def _metric_bucket(period: PeriodType, moment: date, start: date) -> int:
    if period == "month":
        return moment.day - 1
    return moment.month - 1


def _timeline_labels(period: PeriodType, start: date, end: date) -> list[str]:
    if period == "month":
        days = (end - start).days
        return [f"{start.day + offset:02d}" for offset in range(days)]
    return [f"{month:02d}" for month in range(1, 13)]


def _build_metrics(
    db: SessionDep,
    user_id: uuid.UUID,
    period: PeriodType,
    start: date,
    end: date,
) -> ReportMetrics:
    start_dt = _start_dt(start)
    end_dt = _start_dt(end)

    books_added = db.scalar(
        select(func.count(Book.id)).where(
            Book.user_id == user_id,
            Book.created_at >= start_dt,
            Book.created_at < end_dt,
        )
    ) or 0
    books_finished = db.scalar(
        select(func.count(Book.id)).where(
            Book.user_id == user_id,
            Book.status == "finished",
            Book.finished_at.is_not(None),
            Book.finished_at >= start_dt,
            Book.finished_at < end_dt,
        )
    ) or 0

    log_filters = [
        ReadingLog.user_id == user_id,
        ReadingLog.date >= start,
        ReadingLog.date < end,
    ]
    reading_log_count = db.scalar(select(func.count(ReadingLog.id)).where(*log_filters)) or 0
    recorded_minutes = db.scalar(
        select(func.count(ReadingLog.id)).where(
            *log_filters, ReadingLog.duration_minutes.is_not(None)
        )
    ) or 0
    reading_minutes: int | None = None
    if recorded_minutes > 0:
        reading_minutes = (
            db.scalar(
                select(func.coalesce(func.sum(ReadingLog.duration_minutes), 0)).where(
                    *log_filters
                )
            )
            or 0
        )

    fragments = list(
        db.scalars(
            select(Fragment).where(
                Fragment.user_id == user_id,
                Fragment.deleted_at.is_(None),
                Fragment.created_at >= start_dt,
                Fragment.created_at < end_dt,
            )
        ).all()
    )
    kinds = Counter(fragment.kind for fragment in fragments)
    tags = Counter(tag for fragment in fragments for tag in (fragment.tags or []))

    labels = _timeline_labels(period, start, end)
    fragment_buckets = [0] * len(labels)
    finished_dates = list(
        db.scalars(
            select(Book.finished_at).where(
                Book.user_id == user_id,
                Book.status == "finished",
                Book.finished_at.is_not(None),
                Book.finished_at >= start_dt,
                Book.finished_at < end_dt,
            )
        ).all()
    )
    book_buckets = [0] * len(labels)
    for fragment in fragments:
        index = _metric_bucket(period, fragment.created_at.date(), start)
        if 0 <= index < len(fragment_buckets):
            fragment_buckets[index] += 1
    for finished_at in finished_dates:
        if finished_at is None:
            continue
        if finished_at.tzinfo is None:
            finished_at = finished_at.replace(tzinfo=UTC)
        index = _metric_bucket(period, finished_at.date(), start)
        if 0 <= index < len(book_buckets):
            book_buckets[index] += 1

    timeline = [
        ReportTimelinePoint(
            label=label, fragments=fragment_buckets[index], books_finished=book_buckets[index]
        )
        for index, label in enumerate(labels)
    ]

    return ReportMetrics(
        books_added=books_added,
        books_finished=books_finished,
        reading_log_count=reading_log_count,
        reading_minutes=reading_minutes,
        fragment_count=len(fragments),
        fragments_by_kind=dict(kinds),
        tag_distribution=[
            ReportTagCount(tag=tag, count=count)
            for tag, count in tags.most_common(10)
        ],
        timeline=timeline,
    )


def _insights_for(
    db: SessionDep,
    user_id: uuid.UUID,
    period: PeriodType,
    start: date,
    end: date,
) -> list[ReportInsight]:
    if not llm.llm_available():
        return []

    fragments = list(
        db.scalars(
            select(Fragment)
            .where(
                Fragment.user_id == user_id,
                Fragment.deleted_at.is_(None),
                Fragment.include_in_ai.is_(True),
                Fragment.created_at >= _start_dt(start),
                Fragment.created_at < _start_dt(end),
            )
            .order_by(Fragment.created_at.desc())
            .limit(40)
        ).all()
    )
    if not fragments:
        return []

    context = "\n".join(
        f"- [{fragment.id}] {fragment.kind}: "
        f"{(fragment.excerpt_text or fragment.content_text or fragment.title or '')[:160]}"
        for fragment in fragments
    )
    prompt = (
        "You are MARGIN AI, a reading archive companion. Based only on the records "
        "below, write up to 3 short observations about recurring themes or changes. "
        "Each observation must reference at least one record id in square brackets. "
        'Return strict JSON: [{"text": "...", "source_ids": ["<uuid>", ...]}]. '
        "Do not invent records.\n\n" + context
    )
    try:
        raw = llm.complete_chat(
            [
                {"role": "system", "content": "You write concise archive observations."},
                {"role": "user", "content": prompt},
            ]
        )
    except Exception:  # noqa: BLE001 - report generation must not fail on upstream errors
        return []

    try:
        parsed = json.loads(raw.strip().strip("`").removeprefix("json").strip())
    except json.JSONDecodeError:
        return []

    by_id = {str(fragment.id): fragment for fragment in fragments}
    insights: list[ReportInsight] = []
    if not isinstance(parsed, list):
        return []
    for item in parsed[:3]:
        if not isinstance(item, dict) or not isinstance(item.get("text"), str):
            continue
        sources: list[ReportSourceRef] = []
        for source_id in item.get("source_ids") or []:
            fragment = by_id.get(str(source_id))
            if fragment is None:
                continue
            sources.append(
                ReportSourceRef(
                    fragment_id=fragment.id,
                    book_id=fragment.book_id,
                    label=(fragment.title or fragment.excerpt_text or fragment.content_text or "")
                    [:80],
                )
            )
        if sources:
            insights.append(ReportInsight(text=item["text"], sources=sources))
    return insights


def _snapshot_info(snapshot: ReportSnapshot | None) -> ReportSnapshotInfo | None:
    if snapshot is None:
        return None
    return ReportSnapshotInfo(
        id=snapshot.id, version=snapshot.version, generated_at=snapshot.generated_at
    )


def _latest_snapshot(
    db: SessionDep, user_id: uuid.UUID, period: PeriodType, key: str
) -> ReportSnapshot | None:
    return db.scalar(
        select(ReportSnapshot)
        .where(
            ReportSnapshot.user_id == user_id,
            ReportSnapshot.period_type == period,
            ReportSnapshot.period_key == key,
        )
        .order_by(ReportSnapshot.version.desc())
        .limit(1)
    )


@router.get("", response_model=ReportResponse)
def get_report(
    user: CurrentUser,
    db: SessionDep,
    period: PeriodType = "month",
    date_filter: Annotated[str | None, Query(alias="date")] = None,
) -> ReportResponse:
    key, start, end = _parse_period(period, date_filter)
    metrics = _build_metrics(db, user.id, period, start, end)
    snapshot = _latest_snapshot(db, user.id, period, key)

    insights: list[ReportInsight] = []
    if snapshot is not None:
        insights = [ReportInsight.model_validate(item) for item in snapshot.insights or []]

    return ReportResponse(
        period_type=period,
        period_key=key,
        metrics=metrics,
        insights=insights,
        ai_available=llm.llm_available(),
        snapshot=_snapshot_info(snapshot),
    )


@router.post("/generate", response_model=ReportResponse)
def generate_report(
    user: CurrentUser,
    db: SessionDep,
    period: PeriodType = "month",
    date_filter: Annotated[str | None, Query(alias="date")] = None,
) -> ReportResponse:
    key, start, end = _parse_period(period, date_filter)
    metrics = _build_metrics(db, user.id, period, start, end)
    insights = _insights_for(db, user.id, period, start, end)

    latest = _latest_snapshot(db, user.id, period, key)
    version = (latest.version + 1) if latest is not None else 1
    source_refs = [
        {"type": "fragment", "id": str(source.fragment_id), "label": source.label}
        for insight in insights
        for source in insight.sources
        if source.fragment_id is not None
    ]
    snapshot = None
    for _ in range(3):
        snapshot = ReportSnapshot(
            user_id=user.id,
            period_type=period,
            period_key=key,
            metrics=metrics.model_dump(),
            insights=[insight.model_dump(mode="json") for insight in insights],
            source_refs=source_refs,
            version=version,
        )
        db.add(snapshot)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            latest = _latest_snapshot(db, user.id, period, key)
            version = (latest.version + 1) if latest is not None else 1
            continue
        db.refresh(snapshot)
        break
    else:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "REPORT_BUSY",
                "message": "Could not save the report snapshot, please retry",
            },
        )

    return ReportResponse(
        period_type=period,
        period_key=key,
        metrics=metrics,
        insights=insights,
        ai_available=llm.llm_available(),
        snapshot=_snapshot_info(snapshot),
    )
