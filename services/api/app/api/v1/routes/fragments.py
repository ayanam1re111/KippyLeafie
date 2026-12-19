import uuid
from datetime import UTC, datetime, timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import delete, func, or_, select

from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import (
    FragmentCreate,
    FragmentKind,
    FragmentListResponse,
    FragmentResponse,
    FragmentUpdate,
    PinRequest,
    SnoozeRequest,
)
from app.api.v1.utils import like_pattern, reject_null_fields
from app.db.models import Book, Connection, Fragment

router = APIRouter(prefix="/fragments", tags=["fragments"])

SortKey = Literal["created_desc", "updated_desc"]

_SORT_ORDERS = {
    "created_desc": lambda: Fragment.created_at.desc(),
    "updated_desc": lambda: Fragment.updated_at.desc(),
}


def _fragment_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "FRAGMENT_NOT_FOUND", "message": "Fragment not found"},
    )


def _book_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "BOOK_NOT_FOUND", "message": "Book not found"},
    )


def _validate_body(kind: str, excerpt_text: str | None, content_text: str | None) -> None:
    has_excerpt = bool((excerpt_text or "").strip())
    has_content = bool((content_text or "").strip())

    if kind == "highlight" and not has_excerpt:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={
                "code": "INVALID_FRAGMENT_BODY",
                "message": "highlight fragments require excerpt_text",
            },
        )
    if kind != "highlight" and not has_content:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={
                "code": "INVALID_FRAGMENT_BODY",
                "message": f"{kind} fragments require content_text",
            },
        )


def _ensure_owned_book(db: SessionDep, user_id, book_id: uuid.UUID | None) -> None:
    if book_id is None:
        return
    book = db.scalar(
        select(Book.id).where(Book.id == book_id, Book.user_id == user_id)
    )
    if book is None:
        raise _book_not_found()


def _get_owned_fragment(db: SessionDep, user_id, fragment_id: uuid.UUID) -> Fragment:
    fragment = db.scalar(
        select(Fragment).where(
            Fragment.id == fragment_id,
            Fragment.user_id == user_id,
            Fragment.deleted_at.is_(None),
        )
    )
    if fragment is None:
        raise _fragment_not_found()
    return fragment


@router.get("", response_model=FragmentListResponse)
def list_fragments(
    user: CurrentUser,
    db: SessionDep,
    q: str | None = Query(default=None, max_length=200),
    kind_filter: Annotated[FragmentKind | None, Query(alias="kind")] = None,
    book_id: uuid.UUID | None = None,
    pinned: bool | None = None,
    sort: SortKey = "created_desc",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> FragmentListResponse:
    filters = [Fragment.user_id == user.id, Fragment.deleted_at.is_(None)]
    if q and q.strip():
        pattern = like_pattern(q.strip())
        filters.append(
            or_(
                Fragment.title.ilike(pattern, escape="\\"),
                Fragment.excerpt_text.ilike(pattern, escape="\\"),
                Fragment.content_text.ilike(pattern, escape="\\"),
            )
        )
    if kind_filter is not None:
        filters.append(Fragment.kind == kind_filter)
    if book_id is not None:
        filters.append(Fragment.book_id == book_id)
    if pinned is not None:
        filters.append(Fragment.is_pinned == pinned)

    total = db.scalar(select(func.count(Fragment.id)).where(*filters)) or 0
    statement = (
        select(Fragment)
        .where(*filters)
        .order_by(_SORT_ORDERS[sort]())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = list(db.scalars(statement).all())
    return FragmentListResponse(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=FragmentResponse, status_code=status.HTTP_201_CREATED)
def create_fragment(
    payload: FragmentCreate, user: CurrentUser, db: SessionDep
) -> Fragment:
    _validate_body(payload.kind, payload.excerpt_text, payload.content_text)
    _ensure_owned_book(db, user.id, payload.book_id)

    fragment = Fragment(user_id=user.id, **payload.model_dump())
    db.add(fragment)
    db.commit()
    db.refresh(fragment)
    return fragment


@router.get("/{fragment_id}", response_model=FragmentResponse)
def get_fragment(
    fragment_id: uuid.UUID, user: CurrentUser, db: SessionDep
) -> Fragment:
    return _get_owned_fragment(db, user.id, fragment_id)


@router.patch("/{fragment_id}", response_model=FragmentResponse)
def update_fragment(
    fragment_id: uuid.UUID,
    payload: FragmentUpdate,
    user: CurrentUser,
    db: SessionDep,
) -> Fragment:
    fragment = _get_owned_fragment(db, user.id, fragment_id)
    changes = payload.model_dump(exclude_unset=True)
    reject_null_fields(changes, {"kind", "tags", "include_in_ai", "is_pinned"})

    if "book_id" in changes:
        _ensure_owned_book(db, user.id, changes["book_id"])

    kind = changes.get("kind", fragment.kind)
    excerpt = changes.get("excerpt_text", fragment.excerpt_text)
    content = changes.get("content_text", fragment.content_text)
    _validate_body(kind, excerpt, content)

    for field, value in changes.items():
        setattr(fragment, field, value)

    db.commit()
    db.refresh(fragment)
    return fragment


@router.delete("/{fragment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_fragment(
    fragment_id: uuid.UUID, user: CurrentUser, db: SessionDep
) -> None:
    fragment = _get_owned_fragment(db, user.id, fragment_id)
    db.execute(
        delete(Connection).where(
            Connection.user_id == user.id,
            or_(
                Connection.from_fragment_id == fragment.id,
                Connection.to_fragment_id == fragment.id,
            ),
        )
    )
    fragment.deleted_at = datetime.now(UTC)
    db.commit()


@router.post("/{fragment_id}/pin", response_model=FragmentResponse)
def pin_fragment(
    fragment_id: uuid.UUID,
    payload: PinRequest,
    user: CurrentUser,
    db: SessionDep,
) -> Fragment:
    fragment = _get_owned_fragment(db, user.id, fragment_id)
    fragment.is_pinned = payload.pinned
    db.commit()
    db.refresh(fragment)
    return fragment


@router.post("/{fragment_id}/snooze", response_model=FragmentResponse)
def snooze_fragment(
    fragment_id: uuid.UUID,
    payload: SnoozeRequest,
    user: CurrentUser,
    db: SessionDep,
) -> Fragment:
    fragment = _get_owned_fragment(db, user.id, fragment_id)
    fragment.snoozed_until = datetime.now(UTC) + timedelta(days=payload.days)
    db.commit()
    db.refresh(fragment)
    return fragment


@router.delete("/{fragment_id}/snooze", response_model=FragmentResponse)
def unsnooze_fragment(
    fragment_id: uuid.UUID, user: CurrentUser, db: SessionDep
) -> Fragment:
    fragment = _get_owned_fragment(db, user.id, fragment_id)
    fragment.snoozed_until = None
    db.commit()
    db.refresh(fragment)
    return fragment
