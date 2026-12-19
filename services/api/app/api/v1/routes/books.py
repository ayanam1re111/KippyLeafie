import uuid
from datetime import UTC, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, or_, select, update

from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import (
    BookArchiveResponse,
    BookArchiveStats,
    BookCreate,
    BookListResponse,
    BookLookupRequest,
    BookLookupResponse,
    BookResponse,
    BookStatus,
    BookUpdate,
)
from app.api.v1.utils import like_pattern, reject_null_fields
from app.db.models import Book, Connection, Fragment, ReadingLog
from app.services.covers import lookup_book_metadata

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
        pattern = like_pattern(q.strip())
        filters.append(
            or_(
                Book.title.ilike(pattern, escape="\\"),
                Book.author.ilike(pattern, escape="\\"),
            )
        )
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


@router.post("/lookup", response_model=BookLookupResponse)
def lookup_book(
    payload: BookLookupRequest, user: CurrentUser
) -> BookLookupResponse:
    found = lookup_book_metadata(payload.title)
    if not found:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "BOOK_NOT_FOUND",
                "message": "No book details found for this title",
            },
        )
    return BookLookupResponse(
        author=found.get("author"),
        description=found.get("description"),
    )


@router.get("/{book_id}", response_model=BookResponse)
def get_book(book_id: uuid.UUID, user: CurrentUser, db: SessionDep) -> Book:
    return _get_owned_book(db, user.id, book_id)


@router.patch("/{book_id}", response_model=BookResponse)
def update_book(
    book_id: uuid.UUID, payload: BookUpdate, user: CurrentUser, db: SessionDep
) -> Book:
    book = _get_owned_book(db, user.id, book_id)
    changes = payload.model_dump(exclude_unset=True)
    reject_null_fields(changes, {"title", "status", "source"})
    for field, value in changes.items():
        setattr(book, field, value)

    if "status" in changes:
        now = datetime.now(UTC)
        if book.status in ("reading", "finished") and book.started_at is None:
            book.started_at = now
        if book.status == "finished":
            if book.finished_at is None:
                book.finished_at = now
        else:
            book.finished_at = None

    db.commit()
    db.refresh(book)
    return book


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book(book_id: uuid.UUID, user: CurrentUser, db: SessionDep) -> None:
    book = _get_owned_book(db, user.id, book_id)
    # Keep the user's fragments and reading history; only unlink the deleted book.
    db.execute(
        update(Fragment)
        .where(Fragment.user_id == user.id, Fragment.book_id == book.id)
        .values(book_id=None)
    )
    db.execute(
        update(ReadingLog)
        .where(ReadingLog.user_id == user.id, ReadingLog.book_id == book.id)
        .values(book_id=None)
    )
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
    alive_fragment_ids = select(Fragment.id).where(
        Fragment.user_id == user.id, Fragment.deleted_at.is_(None)
    )
    connection_count = db.scalar(
        select(func.count(Connection.id)).where(
            Connection.user_id == user.id,
            Connection.status == "confirmed",
            Connection.from_fragment_id.in_(alive_fragment_ids),
            Connection.to_fragment_id.in_(alive_fragment_ids),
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
