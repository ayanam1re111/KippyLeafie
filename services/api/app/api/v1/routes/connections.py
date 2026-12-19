import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError

from app.api.v1.access import get_owned_fragment
from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import (
    ConnectionCreate,
    ConnectionResponse,
    ConnectionUpdate,
    FragmentConnectionResponse,
)
from app.db.models import Connection, Fragment

router = APIRouter(tags=["connections"])

StatusFilter = Literal["all", "confirmed", "suggested", "dismissed"]


def _connection_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "CONNECTION_NOT_FOUND", "message": "Connection not found"},
    )


def _get_owned_connection(
    db: SessionDep, user_id: uuid.UUID, connection_id: uuid.UUID
) -> Connection:
    connection = db.scalar(
        select(Connection).where(
            Connection.id == connection_id, Connection.user_id == user_id
        )
    )
    if connection is None:
        raise _connection_not_found()
    return connection


@router.get(
    "/fragments/{fragment_id}/connections",
    response_model=list[FragmentConnectionResponse],
)
def list_fragment_connections(
    fragment_id: uuid.UUID,
    user: CurrentUser,
    db: SessionDep,
    status_filter: Annotated[StatusFilter, Query(alias="status")] = "all",
) -> list[FragmentConnectionResponse]:
    fragment = get_owned_fragment(db, user.id, fragment_id)

    filters = [
        Connection.user_id == user.id,
        or_(
            Connection.from_fragment_id == fragment.id,
            Connection.to_fragment_id == fragment.id,
        ),
    ]
    if status_filter != "all":
        filters.append(Connection.status == status_filter)

    connections = list(
        db.scalars(select(Connection).where(*filters).order_by(Connection.created_at.desc())).all()
    )
    if not connections:
        return []

    other_ids = {
        connection.to_fragment_id
        if connection.from_fragment_id == fragment.id
        else connection.from_fragment_id
        for connection in connections
    }
    others = db.scalars(
        select(Fragment).where(
            Fragment.user_id == user.id,
            Fragment.deleted_at.is_(None),
            Fragment.id.in_(other_ids),
        )
    ).all()
    other_by_id = {other.id: other for other in others}

    results: list[FragmentConnectionResponse] = []
    for connection in connections:
        other_id = (
            connection.to_fragment_id
            if connection.from_fragment_id == fragment.id
            else connection.from_fragment_id
        )
        other = other_by_id.get(other_id)
        if other is None:
            continue
        results.append(
            FragmentConnectionResponse(
                id=connection.id,
                from_fragment_id=connection.from_fragment_id,
                to_fragment_id=connection.to_fragment_id,
                relation_type=connection.relation_type,
                explanation=connection.explanation,
                origin=connection.origin,
                status=connection.status,
                created_at=connection.created_at,
                other_fragment=other,
            )
        )
    return results


@router.post(
    "/connections",
    response_model=ConnectionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_connection(
    payload: ConnectionCreate, user: CurrentUser, db: SessionDep
) -> Connection:
    if payload.from_fragment_id == payload.to_fragment_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={
                "code": "SAME_FRAGMENT",
                "message": "A fragment cannot be connected to itself",
            },
        )

    get_owned_fragment(db, user.id, payload.from_fragment_id)
    get_owned_fragment(db, user.id, payload.to_fragment_id)

    existing = db.scalar(
        select(Connection).where(
            Connection.user_id == user.id,
            or_(
                (Connection.from_fragment_id == payload.from_fragment_id)
                & (Connection.to_fragment_id == payload.to_fragment_id),
                (Connection.from_fragment_id == payload.to_fragment_id)
                & (Connection.to_fragment_id == payload.from_fragment_id),
            ),
        )
    )
    if existing is not None:
        if existing.status != "dismissed":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "CONNECTION_EXISTS",
                    "message": "These fragments are already connected",
                },
            )
        existing.relation_type = payload.relation_type
        existing.explanation = payload.explanation
        existing.origin = payload.origin
        existing.status = payload.status
        db.commit()
        db.refresh(existing)
        return existing

    connection = Connection(user_id=user.id, **payload.model_dump())
    db.add(connection)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "CONNECTION_EXISTS",
                "message": "These fragments are already connected",
            },
        ) from exc
    db.refresh(connection)
    return connection


@router.patch("/connections/{connection_id}", response_model=ConnectionResponse)
def update_connection(
    connection_id: uuid.UUID,
    payload: ConnectionUpdate,
    user: CurrentUser,
    db: SessionDep,
) -> Connection:
    connection = _get_owned_connection(db, user.id, connection_id)
    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(connection, field, value)
    db.commit()
    db.refresh(connection)
    return connection
