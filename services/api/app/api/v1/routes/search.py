from fastapi import APIRouter, Query
from sqlalchemy import String, cast, or_, select

from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import SearchFragmentHit, SearchResponse
from app.api.v1.utils import like_pattern
from app.db.models import Book, Fragment

router = APIRouter(prefix="/search", tags=["search"])


@router.get("", response_model=SearchResponse)
def global_search(
    user: CurrentUser,
    db: SessionDep,
    q: str = Query(min_length=1, max_length=200),
    types: str = "books,fragments",
    limit: int = Query(default=20, ge=1, le=50),
) -> SearchResponse:
    query = q.strip()
    if not query:
        return SearchResponse(query="", books=[], fragments=[])
    wanted = {item.strip() for item in types.split(",") if item.strip()}
    pattern = like_pattern(query)

    books = []
    fragments = []

    if "books" in wanted:
        books = list(
            db.scalars(
                select(Book)
                .where(
                    Book.user_id == user.id,
                    or_(
                        Book.title.ilike(pattern, escape="\\"),
                        Book.author.ilike(pattern, escape="\\"),
                        Book.isbn.ilike(pattern, escape="\\"),
                    ),
                )
                .order_by(Book.updated_at.desc())
                .limit(limit)
            ).all()
        )

    if "fragments" in wanted:
        rows = list(
            db.scalars(
                select(Fragment)
                .where(
                    Fragment.user_id == user.id,
                    Fragment.deleted_at.is_(None),
                    or_(
                        Fragment.title.ilike(pattern, escape="\\"),
                        Fragment.excerpt_text.ilike(pattern, escape="\\"),
                        Fragment.content_text.ilike(pattern, escape="\\"),
                        cast(Fragment.tags, String).ilike(pattern, escape="\\"),
                    ),
                )
                .order_by(Fragment.updated_at.desc())
                .limit(limit)
            ).all()
        )
        book_ids = {fragment.book_id for fragment in rows if fragment.book_id is not None}
        book_titles = {}
        if book_ids:
            for book in db.scalars(
                select(Book).where(Book.id.in_(book_ids), Book.user_id == user.id)
            ).all():
                book_titles[book.id] = book.title
        for fragment in rows:
            hit = SearchFragmentHit.model_validate(fragment)
            hit.book_title = book_titles.get(fragment.book_id) if fragment.book_id else None
            fragments.append(hit)

    return SearchResponse(query=query, books=books, fragments=fragments)
