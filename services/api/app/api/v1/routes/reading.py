import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.v1.access import get_owned_book
from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import ReadingLogCreate, ReadingLogResponse, ReadingLogUpdate
from app.api.v1.utils import reject_null_fields
from app.db.models import ReadingLog

router = APIRouter(tags=["reading"])


def _log_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "READING_LOG_NOT_FOUND", "message": "Reading log not found"},
    )


def _get_owned_log(db: SessionDep, user_id: uuid.UUID, log_id: uuid.UUID) -> ReadingLog:
    log = db.scalar(
        select(ReadingLog).where(
            ReadingLog.id == log_id, ReadingLog.user_id == user_id
        )
    )
    if log is None:
        raise _log_not_found()
    return log


@router.get("/books/{book_id}/reading-logs", response_model=list[ReadingLogResponse])
def list_reading_logs(
    book_id: uuid.UUID, user: CurrentUser, db: SessionDep
) -> list[ReadingLog]:
    book = get_owned_book(db, user.id, book_id)
    return list(
        db.scalars(
            select(ReadingLog)
            .where(ReadingLog.user_id == user.id, ReadingLog.book_id == book.id)
            .order_by(ReadingLog.date.desc(), ReadingLog.created_at.desc())
        ).all()
    )


@router.post(
    "/books/{book_id}/reading-logs",
    response_model=ReadingLogResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_reading_log(
    book_id: uuid.UUID,
    payload: ReadingLogCreate,
    user: CurrentUser,
    db: SessionDep,
) -> ReadingLog:
    book = get_owned_book(db, user.id, book_id)
    changes = payload.model_dump(exclude_unset=True)
    if changes.get("date") is None:
        changes["date"] = datetime.now(UTC).date()
    log = ReadingLog(user_id=user.id, book_id=book.id, **changes)
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


@router.patch("/reading-logs/{log_id}", response_model=ReadingLogResponse)
def update_reading_log(
    log_id: uuid.UUID, payload: ReadingLogUpdate, user: CurrentUser, db: SessionDep
) -> ReadingLog:
    log = _get_owned_log(db, user.id, log_id)
    changes = payload.model_dump(exclude_unset=True)
    reject_null_fields(changes, {"date"})
    for field, value in changes.items():
        setattr(log, field, value)
    db.commit()
    db.refresh(log)
    return log


@router.delete("/reading-logs/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reading_log(log_id: uuid.UUID, user: CurrentUser, db: SessionDep) -> None:
    log = _get_owned_log(db, user.id, log_id)
    db.delete(log)
    db.commit()
