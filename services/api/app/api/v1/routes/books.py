import uuid
from datetime import UTC, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, or_, select

from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import (
    BookArchiveResponse,
    BookArchiveStats,
    BookCreate,
    BookListResponse,
    BookResponse,
    BookStatus,
    BookUpdate,
)
from app.db.models import Book, Connection, Fragment, ReadingLog

router = APIRouter(prefix="/books", tags=["books"])

SortKey = Literal["updated_desc", "created_desc", "title_asc"]

_SORT_ORDERS = {
    "updated_desc": lambda: Book.updated_at.desc(),
    "created_desc": lambda: Book.created_at.desc(),
    "title_asc": lambda: Book.title.asc(),
}


def _book_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "BOOK_NOT_FOUND", "message": "Book not found"},
    )


def _get_owned_book(db: SessionDep, user_id, book_id) -> Book:
    book = db.scalar(
        select(Book).where(Book.id == book_id, Book.user_id == user_id)
    )
    if book is None:
        raise _book_not_found()
    return book


@router.get("", response_model=BookListResponse)
def list_books(
    user: CurrentUser,
    db: SessionDep,
    q: str | None = Query(default=None, max_length=200),
    status_filter: Annotated[BookStatus | None, Query(alias="status")] = None,
    sort: SortKey = "updated_desc",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> BookListResponse:
    filters = [Book.user_id == user.id]
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        filters.append(or_(Book.title.ilike(pattern), Book.author.ilike(pattern)))
    if status_filter is not None:
        filters.append(Book.status == status_filter)

    total = db.scalar(select(func.count(Book.id)).where(*filters)) or 0
    statement = (
        select(Book)
        .where(*filters)
        .order_by(_SORT_ORDERS[sort]())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = list(db.scalars(statement).all())
    return BookListResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=BookResponse, status_code=status.HTTP_201_CREATED)
def create_book(payload: BookCreate, user: CurrentUser, db: SessionDep) -> Book:
    book = Book(user_id=user.id, **payload.model_dump())
    now = datetime.now(UTC)
    if book.status == "reading":
        book.started_at = now
    elif book.status == "finished":
        book.started_at = now
        book.finished_at = now
    db.add(book)
    db.commit()
    db.refresh(book)
    return book


@router.get("/{book_id}", response_model=BookResponse)
def get_book(book_id: uuid.UUID, user: CurrentUser, db: SessionDep) -> Book:
    return _get_owned_book(db, user.id, book_id)


@router.patch("/{book_id}", response_model=BookResponse)
def update_book(
    book_id: uuid.UUID, payload: BookUpdate, user: CurrentUser, db: SessionDep
) -> Book:
    book = _get_owned_book(db, user.id, book_id)
    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(book, field, value)

    if changes.get("status") == "reading" and book.started_at is None:
        book.started_at = datetime.now(UTC)
    if changes.get("status") == "finished" and book.finished_at is None:
        book.finished_at = datetime.now(UTC)

    db.commit()
    db.refresh(book)
    return book


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book(book_id: uuid.UUID, user: CurrentUser, db: SessionDep) -> None:
    book = _get_owned_book(db, user.id, book_id)
    db.delete(book)
    db.commit()


@router.get("/{book_id}/archive", response_model=BookArchiveResponse)
def book_archive(
    book_id: uuid.UUID, user: CurrentUser, db: SessionDep
) -> BookArchiveResponse:
    book = _get_owned_book(db, user.id, book_id)

    fragment_filters = [
        Fragment.user_id == user.id,
        Fragment.book_id == book.id,
        Fragment.deleted_at.is_(None),
    ]
    fragments = list(
        db.scalars(
            select(Fragment)
            .where(*fragment_filters)
            .order_by(Fragment.created_at.desc())
            .limit(20)
        ).all()
    )
    fragment_count = db.scalar(
        select(func.count(Fragment.id)).where(*fragment_filters)
    ) or 0
    reading_log_count = db.scalar(
        select(func.count(ReadingLog.id)).where(
            ReadingLog.user_id == user.id, ReadingLog.book_id == book.id
        )
    ) or 0

    book_fragment_ids = select(Fragment.id).where(*fragment_filters)
    connection_count = db.scalar(
        select(func.count(Connection.id)).where(
            Connection.user_id == user.id,
            or_(
                Connection.from_fragment_id.in_(book_fragment_ids),
                Connection.to_fragment_id.in_(book_fragment_ids),
            ),
        )
    ) or 0

    return BookArchiveResponse(
        book=BookResponse.model_validate(book),
        fragments=fragments,
        stats=BookArchiveStats(
            fragment_count=fragment_count,
            reading_log_count=reading_log_count,
            connection_count=connection_count,
        ),
    )
