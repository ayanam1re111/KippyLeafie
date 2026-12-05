import json
import re
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select

from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import (
    ConversationCreate,
    ConversationDetailResponse,
    ConversationResponse,
    MessageCreate,
    MessageResponse,
)
from app.db.models import Book, Conversation, Fragment, Message, User
from app.services import llm

router = APIRouter(prefix="/agent", tags=["agent"])

CONTEXT_LIMIT = 6
HISTORY_LIMIT = 12


def _conversation_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "CONVERSATION_NOT_FOUND", "message": "Conversation not found"},
    )


def _get_owned_conversation(
    db: SessionDep, user_id: uuid.UUID, conversation_id: uuid.UUID
) -> Conversation:
    conversation = db.scalar(
        select(Conversation).where(
            Conversation.id == conversation_id, Conversation.user_id == user_id
        )
    )
    if conversation is None:
        raise _conversation_not_found()
    return conversation


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, default=str)}\n\n"


def _terms(query: str) -> list[str]:
    return [term for term in re.split(r"[^\w\u4e00-\u9fff]+", query.lower()) if len(term) > 1][:10]


def _retrieve_fragments(
    db: SessionDep, user_id: uuid.UUID, query: str
) -> list[Fragment]:
    terms = _terms(query)
    if not terms:
        return []

    rows = list(
        db.scalars(
            select(Fragment)
            .where(
                Fragment.user_id == user_id,
                Fragment.deleted_at.is_(None),
                Fragment.include_in_ai.is_(True),
            )
            .order_by(Fragment.updated_at.desc())
            .limit(300)
        ).all()
    )

    scored: list[tuple[int, Fragment]] = []
    for fragment in rows:
        haystack = " ".join(
            [
                fragment.title or "",
                fragment.excerpt_text or "",
                fragment.content_text or "",
                " ".join(fragment.tags or []),
            ]
        ).lower()
        score = sum(haystack.count(term) for term in terms)
        if score:
            if fragment.is_pinned:
                score += 1
            scored.append((score, fragment))

    scored.sort(key=lambda item: (item[0], item[1].updated_at), reverse=True)
    return [fragment for _, fragment in scored[:CONTEXT_LIMIT]]


def _citations(db: SessionDep, user_id: uuid.UUID, fragments: list[Fragment]) -> list[dict]:
    book_ids = {fragment.book_id for fragment in fragments if fragment.book_id}
    titles: dict[uuid.UUID, str] = {}
    if book_ids:
        for book in db.scalars(
            select(Book).where(Book.id.in_(book_ids), Book.user_id == user_id)
        ).all():
            titles[book.id] = book.title

    citations = []
    for fragment in fragments:
        snippet = (fragment.excerpt_text or fragment.content_text or fragment.title or "").strip()
        citations.append(
            {
                "fragment_id": str(fragment.id),
                "book_id": str(fragment.book_id) if fragment.book_id else None,
                "book_title": titles.get(fragment.book_id) if fragment.book_id else None,
                "title": fragment.title,
                "snippet": snippet[:180],
                "page": fragment.page,
                "chapter": fragment.chapter,
                "created_at": fragment.created_at.isoformat(),
            }
        )
    return citations


def _build_messages(
    user: User,
    history: list[Message],
    question: str,
    fragments: list[Fragment],
    book_titles: dict[uuid.UUID, str],
) -> list[dict]:
    language = "Simplified Chinese" if user.locale == "zh-CN" else "English"
    context_lines = []
    for fragment in fragments:
        book = book_titles.get(fragment.book_id) if fragment.book_id else None
        context_lines.append(
            f"[fragment:{fragment.id}] ({fragment.kind}"
            f"{', ' + book if book else ''}"
            f"{', p.' + str(fragment.page) if fragment.page else ''}) "
            f"{(fragment.excerpt_text or fragment.content_text or fragment.title or '')[:400]}"
        )
    context = "\n".join(context_lines) or "(no matching records in the archive)"
    system = (
        "You are MARGIN AI, a companion for the user's private reading archive. "
        f"Answer in {language} unless the user explicitly asks for another language. "
        "Use only the archive records provided; never invent quotes, books, or user memories. "
        "When you use a record, cite it inline as [fragment:<id>]. "
        "If the archive does not contain a reliable answer, say so plainly. "
        "You cannot modify or delete records.\n\n"
        f"Archive records for this turn:\n{context}"
    )
    messages: list[dict] = [{"role": "system", "content": system}]
    for message in history:
        if message.role in ("user", "assistant") and message.status != "error":
            messages.append({"role": message.role, "content": message.content})
    messages.append({"role": "user", "content": question})
    return messages


@router.get("/conversations", response_model=list[ConversationResponse])
def list_conversations(user: CurrentUser, db: SessionDep) -> list[Conversation]:
    return list(
        db.scalars(
            select(Conversation)
            .where(Conversation.user_id == user.id)
            .order_by(Conversation.last_activity_at.desc())
        ).all()
    )


@router.post(
    "/conversations",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_conversation(
    payload: ConversationCreate, user: CurrentUser, db: SessionDep
) -> Conversation:
    conversation = Conversation(user_id=user.id, title=payload.title)
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


@router.get(
    "/conversations/{conversation_id}", response_model=ConversationDetailResponse
)
def get_conversation(
    conversation_id: uuid.UUID, user: CurrentUser, db: SessionDep
) -> ConversationDetailResponse:
    conversation = _get_owned_conversation(db, user.id, conversation_id)
    messages = list(
        db.scalars(
            select(Message)
            .where(Message.conversation_id == conversation.id)
            .order_by(Message.created_at.asc())
        ).all()
    )
    return ConversationDetailResponse(
        id=conversation.id,
        title=conversation.title,
        created_at=conversation.created_at,
        last_activity_at=conversation.last_activity_at,
        messages=[MessageResponse.model_validate(message) for message in messages],
    )


@router.post("/conversations/{conversation_id}/messages")
async def send_message(
    conversation_id: uuid.UUID,
    payload: MessageCreate,
    user: CurrentUser,
    db: SessionDep,
) -> StreamingResponse:
    conversation = _get_owned_conversation(db, user.id, conversation_id)
    question = payload.content.strip()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={"code": "EMPTY_MESSAGE", "message": "Message cannot be empty"},
        )
    if not llm.llm_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "AI_NOT_CONFIGURED",
                "message": "MARGIN AI is not configured on this server",
            },
        )

    now = datetime.now(UTC)
    if not conversation.title:
        conversation.title = question[:80]
    conversation.last_activity_at = now

    user_message = Message(
        conversation_id=conversation.id, role="user", content=question
    )
    db.add(user_message)
    db.commit()
    db.refresh(user_message)

    history = list(
        db.scalars(
            select(Message)
            .where(
                Message.conversation_id == conversation.id, Message.id != user_message.id
            )
            .order_by(Message.created_at.desc())
            .limit(HISTORY_LIMIT)
        ).all()
    )[::-1]

    fragments = _retrieve_fragments(db, user.id, question)
    citations = _citations(db, user.id, fragments)
    book_ids = {fragment.book_id for fragment in fragments if fragment.book_id}
    book_titles = {}
    if book_ids:
        for book in db.scalars(
            select(Book).where(Book.id.in_(book_ids), Book.user_id == user.id)
        ).all():
            book_titles[book.id] = book.title

    messages = _build_messages(user, history, question, fragments, book_titles)
    tool_summary = {"name": "search_archive", "count": len(fragments)}

    async def event_stream():
        yield _sse(
            "tool",
            {
                "name": "search_archive",
                "status": "complete",
                "count": len(fragments),
            },
        )
        yield _sse("citations", {"items": citations})

        parts: list[str] = []
        failed = False
        try:
            async for chunk in llm.stream_chat(messages):
                parts.append(chunk)
                yield _sse("message", {"delta": chunk})
        except Exception:  # noqa: BLE001 - surfaced to the client as a stable error event
            failed = True
            yield _sse(
                "error",
                {
                    "code": "AI_UPSTREAM_ERROR",
                    "message": "MARGIN AI could not answer right now. Your message was kept.",
                },
            )

        assistant = Message(
            conversation_id=conversation.id,
            role="assistant",
            content="".join(parts),
            citations=citations,
            tool_summary=tool_summary,
            status="error" if failed else "complete",
        )
        conversation.last_activity_at = datetime.now(UTC)
        db.add(assistant)
        db.commit()
        db.refresh(assistant)

        if not failed:
            yield _sse(
                "done",
                {"message_id": str(assistant.id), "status": "complete"},
            )

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )
