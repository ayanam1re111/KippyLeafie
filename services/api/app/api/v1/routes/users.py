from datetime import UTC, datetime

from fastapi import APIRouter
from sqlalchemy import select

from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import (
    BookResponse,
    FragmentResponse,
    ProfileUpdate,
    UserResponse,
)
from app.api.v1.utils import reject_null_fields
from app.db.models import (
    Book,
    Connection,
    Conversation,
    Fragment,
    Message,
    ReadingLog,
    User,
)

router = APIRouter(prefix="/me", tags=["me"])


@router.get("", response_model=UserResponse)
def get_me(user: CurrentUser) -> User:
    return user


@router.patch("", response_model=UserResponse)
def update_me(payload: ProfileUpdate, user: CurrentUser, db: SessionDep) -> User:
    changes = payload.model_dump(exclude_unset=True)
    reject_null_fields(changes, {"locale"})
    for field, value in changes.items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


@router.get("/export")
def export_archive(user: CurrentUser, db: SessionDep) -> dict:
    books = list(
        db.scalars(select(Book).where(Book.user_id == user.id).order_by(Book.created_at)).all()
    )
    fragments = list(
        db.scalars(
            select(Fragment)
            .where(Fragment.user_id == user.id, Fragment.deleted_at.is_(None))
            .order_by(Fragment.created_at)
        ).all()
    )
    reading_logs = list(
        db.scalars(
            select(ReadingLog)
            .where(ReadingLog.user_id == user.id)
            .order_by(ReadingLog.date)
        ).all()
    )
    alive_ids = {fragment.id for fragment in fragments}
    connections = [
        connection
        for connection in db.scalars(
            select(Connection).where(Connection.user_id == user.id)
        ).all()
        if connection.from_fragment_id in alive_ids
        and connection.to_fragment_id in alive_ids
    ]
    conversations = list(
        db.scalars(
            select(Conversation).where(Conversation.user_id == user.id)
        ).all()
    )
    messages = list(
        db.scalars(
            select(Message)
            .where(Message.conversation_id.in_([c.id for c in conversations]))
            .order_by(Message.created_at)
        ).all()
    ) if conversations else []

    return {
        "exported_at": datetime.now(UTC),
        "user": UserResponse.model_validate(user),
        "books": [BookResponse.model_validate(book) for book in books],
        "fragments": [FragmentResponse.model_validate(fragment) for fragment in fragments],
        "reading_logs": [
            {
                "id": log.id,
                "book_id": log.book_id,
                "date": log.date,
                "progress_page": log.progress_page,
                "progress_percent": log.progress_percent,
                "duration_minutes": log.duration_minutes,
                "note": log.note,
                "created_at": log.created_at,
            }
            for log in reading_logs
        ],
        "connections": [
            {
                "id": connection.id,
                "from_fragment_id": connection.from_fragment_id,
                "to_fragment_id": connection.to_fragment_id,
                "relation_type": connection.relation_type,
                "explanation": connection.explanation,
                "origin": connection.origin,
                "status": connection.status,
                "created_at": connection.created_at,
            }
            for connection in connections
        ],
        "conversations": [
            {
                "id": conversation.id,
                "title": conversation.title,
                "created_at": conversation.created_at,
                "last_activity_at": conversation.last_activity_at,
                "messages": [
                    {
                        "id": message.id,
                        "role": message.role,
                        "content": message.content,
                        "citations": message.citations,
                        "status": message.status,
                        "created_at": message.created_at,
                    }
                    for message in messages
                    if message.conversation_id == conversation.id
                ],
            }
            for conversation in conversations
        ],
    }
