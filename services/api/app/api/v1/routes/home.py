import random
import uuid
from collections import Counter
from datetime import UTC, datetime

from fastapi import APIRouter
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError

from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import FragmentResponse, HomeBatchResponse
from app.db.models import Fragment, HomeBatch

router = APIRouter(prefix="/home", tags=["resurfacing"])

BATCH_SIZE = 8
_UNSEEN_AGE_DAYS = 400.0


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value


def _is_in_batch(fragment: Fragment, now: datetime) -> bool:
    if fragment.deleted_at is not None:
        return False
    if fragment.snoozed_until is None:
        return True
    return _as_utc(fragment.snoozed_until) <= now


def _candidates(db: SessionDep, user_id: uuid.UUID, now: datetime) -> list[Fragment]:
    return list(
        db.scalars(
            select(Fragment).where(
                Fragment.user_id == user_id,
                Fragment.deleted_at.is_(None),
                or_(
                    Fragment.snoozed_until.is_(None),
                    Fragment.snoozed_until <= now,
                ),
            )
        ).all()
    )


def _base_score(fragment: Fragment, now: datetime) -> float:
    if fragment.last_surfaced_at is None:
        age = _UNSEEN_AGE_DAYS
    else:
        surfaced = _as_utc(fragment.last_surfaced_at)
        age = min((now - surfaced).total_seconds() / 86400, _UNSEEN_AGE_DAYS)

    score = age
    if fragment.is_pinned:
        score += 25
    if fragment.book_id is not None:
        score += 8
    if (fragment.content_text or "").strip() or (fragment.excerpt_text or "").strip():
        score += 6
    return score


def _select_fragments(db: SessionDep, user_id: uuid.UUID, size: int) -> list[Fragment]:
    now = datetime.now(UTC)
    scored = [
        (_base_score(fragment, now) + random.random() * 3, fragment)
        for fragment in _candidates(db, user_id, now)
    ]

    selected: list[Fragment] = []
    book_counts: Counter[uuid.UUID | None] = Counter()
    kind_counts: Counter[str] = Counter()

    while scored and len(selected) < size:
        best_index = 0
        best_value: float | None = None
        for index, (score, fragment) in enumerate(scored):
            penalty = book_counts[fragment.book_id] * 35 + kind_counts[fragment.kind] * 12
            value = score - penalty
            if best_value is None or value > best_value:
                best_value = value
                best_index = index
        _, chosen = scored.pop(best_index)
        selected.append(chosen)
        book_counts[chosen.book_id] += 1
        kind_counts[chosen.kind] += 1

    for fragment in selected:
        fragment.last_surfaced_at = now
    return selected


def _create_batch(db: SessionDep, user_id: uuid.UUID) -> HomeBatch:
    now = datetime.now(UTC)
    selected = _select_fragments(db, user_id, BATCH_SIZE)
    existing_max = db.scalar(
        select(func.max(HomeBatch.batch_no)).where(HomeBatch.user_id == user_id)
    )
    batch_no = (existing_max or 0) + 1
    if not selected:
        return HomeBatch(
            id=uuid.uuid4(),
            user_id=user_id,
            batch_no=batch_no,
            fragment_ids=[],
            created_at=now,
        )
    for _ in range(3):
        batch = HomeBatch(
            user_id=user_id,
            batch_no=batch_no,
            fragment_ids=[str(fragment.id) for fragment in selected],
        )
        db.add(batch)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            existing_max = db.scalar(
                select(func.max(HomeBatch.batch_no)).where(HomeBatch.user_id == user_id)
            )
            batch_no = (existing_max or 0) + 1
            continue
        db.refresh(batch)
        return batch
    raise RuntimeError("Could not allocate a home batch number")


def _as_uuid_list(raw_ids: list[str]) -> list[uuid.UUID]:
    result: list[uuid.UUID] = []
    for raw in raw_ids:
        try:
            result.append(uuid.UUID(str(raw)))
        except ValueError:
            continue
    return result


def _render_batch(db: SessionDep, user_id: uuid.UUID, batch: HomeBatch) -> HomeBatchResponse:
    ids = list(batch.fragment_ids or [])
    if not ids:
        return HomeBatchResponse(
            id=batch.id,
            batch_no=batch.batch_no,
            fragment_ids=[],
            fragments=[],
            created_at=batch.created_at,
        )

    now = datetime.now(UTC)
    fragments = db.scalars(
        select(Fragment).where(
            Fragment.user_id == user_id,
            Fragment.deleted_at.is_(None),
            Fragment.id.in_(_as_uuid_list(ids)),
        )
    ).all()
    by_id = {str(fragment.id): fragment for fragment in fragments}
    ordered = [
        by_id[fragment_id]
        for fragment_id in ids
        if fragment_id in by_id and _is_in_batch(by_id[fragment_id], now)
    ]
    return HomeBatchResponse(
        id=batch.id,
        batch_no=batch.batch_no,
        fragment_ids=[str(fragment.id) for fragment in ordered],
        fragments=ordered,
        created_at=batch.created_at,
    )


@router.get("/batches/current", response_model=HomeBatchResponse)
def current_batch(user: CurrentUser, db: SessionDep) -> HomeBatchResponse:
    batch = db.scalar(
        select(HomeBatch)
        .where(HomeBatch.user_id == user.id)
        .order_by(HomeBatch.batch_no.desc())
        .limit(1)
    )
    if batch is None:
        batch = _create_batch(db, user.id)
        return _render_batch(db, user.id, batch)
    rendered = _render_batch(db, user.id, batch)
    if not rendered.fragments and _candidates(db, user.id, datetime.now(UTC)):
        batch = _create_batch(db, user.id)
        return _render_batch(db, user.id, batch)
    return rendered


@router.get("/snoozed", response_model=list[FragmentResponse])
def snoozed_fragments(user: CurrentUser, db: SessionDep) -> list[Fragment]:
    now = datetime.now(UTC)
    rows = db.scalars(
        select(Fragment).where(
            Fragment.user_id == user.id,
            Fragment.deleted_at.is_(None),
            Fragment.snoozed_until.is_not(None),
        )
    ).all()
    hidden = [fragment for fragment in rows if _as_utc(fragment.snoozed_until) > now]
    hidden.sort(key=lambda fragment: _as_utc(fragment.snoozed_until))
    return hidden


@router.post("/batches/next", response_model=HomeBatchResponse)
def next_batch(user: CurrentUser, db: SessionDep) -> HomeBatchResponse:
    batch = _create_batch(db, user.id)
    return _render_batch(db, user.id, batch)
