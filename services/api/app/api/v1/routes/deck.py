import uuid
from collections import deque
from typing import Literal

from fastapi import APIRouter, Query
from sqlalchemy import select

from app.api.v1.access import get_owned_book, get_owned_fragment
from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import ConnectionResponse, DeckResponse
from app.db.models import Connection, Fragment

router = APIRouter(prefix="/deck", tags=["deck"])

DeckScope = Literal["all", "book", "focus", "thread"]
DeckSort = Literal["chronological", "connected"]


def _fragment_order(fragments: list[Fragment]) -> list[Fragment]:
    return sorted(fragments, key=lambda fragment: fragment.created_at, reverse=True)


def _graph(
    user_id: uuid.UUID, db: SessionDep
) -> tuple[list[Connection], dict[uuid.UUID, set[uuid.UUID]]]:
    alive_ids = set(
        db.scalars(
            select(Fragment.id).where(
                Fragment.user_id == user_id, Fragment.deleted_at.is_(None)
            )
        ).all()
    )
    connections = [
        connection
        for connection in db.scalars(
            select(Connection).where(
                Connection.user_id == user_id, Connection.status == "confirmed"
            )
        ).all()
        if connection.from_fragment_id in alive_ids
        and connection.to_fragment_id in alive_ids
    ]
    adjacency: dict[uuid.UUID, set[uuid.UUID]] = {}
    for connection in connections:
        adjacency.setdefault(connection.from_fragment_id, set()).add(
            connection.to_fragment_id
        )
        adjacency.setdefault(connection.to_fragment_id, set()).add(
            connection.from_fragment_id
        )
    return connections, adjacency


def _thread_ids(
    root: uuid.UUID, adjacency: dict[uuid.UUID, set[uuid.UUID]], depth: int = 2
) -> set[uuid.UUID]:
    seen = {root}
    queue: deque[tuple[uuid.UUID, int]] = deque([(root, 0)])
    while queue:
        node, level = queue.popleft()
        if level >= depth:
            continue
        for neighbor in adjacency.get(node, set()):
            if neighbor not in seen:
                seen.add(neighbor)
                queue.append((neighbor, level + 1))
    return seen


@router.get("", response_model=DeckResponse)
def deck(
    user: CurrentUser,
    db: SessionDep,
    scope: DeckScope = "all",
    focus: uuid.UUID | None = None,
    book_id: uuid.UUID | None = None,
    thread_id: uuid.UUID | None = None,
    sort: DeckSort = "chronological",
    limit: int = Query(default=60, ge=1, le=100),
) -> DeckResponse:
    filters = [Fragment.user_id == user.id, Fragment.deleted_at.is_(None)]
    focus_fragment_id = focus
    focus_neighbors: set[uuid.UUID] = set()
    connections, adjacency = _graph(user.id, db)

    if thread_id is not None:
        root = get_owned_fragment(db, user.id, thread_id)
        focus_fragment_id = root.id
        ids = _thread_ids(root.id, adjacency)
        filters.append(Fragment.id.in_(ids))
        effective_scope = "thread"
    elif focus is not None:
        root = get_owned_fragment(db, user.id, focus)
        focus_neighbors = set(adjacency.get(root.id, set()))
        ids = focus_neighbors | {root.id}
        filters.append(Fragment.id.in_(ids))
        effective_scope = "focus"
    elif scope == "book":
        effective_scope = "book"
        if book_id is None:
            return DeckResponse(
                scope=effective_scope,
                sort=sort,
                focus_fragment_id=None,
                fragments=[],
                connections=[],
            )
        book = get_owned_book(db, user.id, book_id)
        filters.append(Fragment.book_id == book.id)
    else:
        effective_scope = "all"

    fragments = _fragment_order(list(db.scalars(select(Fragment).where(*filters)).all()))
    if focus_fragment_id is not None:
        focused = [fragment for fragment in fragments if fragment.id == focus_fragment_id]
        others = [fragment for fragment in fragments if fragment.id != focus_fragment_id]
        if sort == "connected" and focus_neighbors:
            near = [fragment for fragment in others if fragment.id in focus_neighbors]
            far = [fragment for fragment in others if fragment.id not in focus_neighbors]
            fragments = focused + near + far
        else:
            fragments = focused + others
    elif sort == "connected":
        anchor = next(
            (fragment for fragment in fragments if adjacency.get(fragment.id)), None
        )
        if anchor is not None:
            first_id = anchor.id
            neighbors = adjacency.get(first_id, set())
            head = [fragment for fragment in fragments if fragment.id == first_id]
            near = [
                fragment
                for fragment in fragments
                if fragment.id in neighbors and fragment.id != first_id
            ]
            far = [
                fragment
                for fragment in fragments
                if fragment.id != first_id and fragment.id not in neighbors
            ]
            fragments = head + near + far
    fragments = fragments[:limit]

    included = {fragment.id for fragment in fragments}
    visible_connections = [
        connection
        for connection in connections
        if connection.from_fragment_id in included and connection.to_fragment_id in included
    ]
    return DeckResponse(
        scope=effective_scope,
        sort=sort,
        focus_fragment_id=focus_fragment_id,
        fragments=fragments,
        connections=[
            ConnectionResponse.model_validate(connection)
            for connection in visible_connections
        ],
    )
