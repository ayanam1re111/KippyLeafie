import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Book, Fragment


def book_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "BOOK_NOT_FOUND", "message": "Book not found"},
    )


def fragment_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "FRAGMENT_NOT_FOUND", "message": "Fragment not found"},
    )


def get_owned_book(db: Session, user_id: uuid.UUID, book_id: uuid.UUID) -> Book:
    book = db.scalar(select(Book).where(Book.id == book_id, Book.user_id == user_id))
    if book is None:
        raise book_not_found()
    return book


def get_owned_fragment(
    db: Session, user_id: uuid.UUID, fragment_id: uuid.UUID
) -> Fragment:
    fragment = db.scalar(
        select(Fragment).where(
            Fragment.id == fragment_id,
            Fragment.user_id == user_id,
            Fragment.deleted_at.is_(None),
        )
    )
    if fragment is None:
        raise fragment_not_found()
    return fragment
