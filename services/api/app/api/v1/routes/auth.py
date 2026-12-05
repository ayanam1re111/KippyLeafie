from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.v1.deps import CurrentUser, SessionDep
from app.api.v1.schemas import LoginRequest, RegisterRequest, UserResponse
from app.core.config import get_settings
from app.core.security import (
    hash_password,
    hash_session_token,
    new_session_token,
    normalize_identifier,
    verify_password,
)
from app.db.models import AuthSession, User

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_session_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=settings.session_cookie_name,
        value=token,
        max_age=settings.session_ttl_days * 24 * 60 * 60,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        path="/",
    )


def _issue_session(db: SessionDep, user: User) -> str:
    settings = get_settings()
    token = new_session_token()
    db.add(
        AuthSession(
            user_id=user.id,
            token_hash=hash_session_token(token),
            expires_at=datetime.now(UTC)
            + timedelta(days=settings.session_ttl_days),
        )
    )
    db.commit()
    return token


def _identifier_column(kind: str):
    return User.email if kind == "email" else User.phone


def _parse_identifier(raw: str) -> tuple[str, str]:
    try:
        return normalize_identifier(raw)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "INVALID_IDENTIFIER", "message": str(exc)},
        ) from exc


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, response: Response, db: SessionDep) -> User:
    kind, value = _parse_identifier(payload.identifier)
    column = _identifier_column(kind)
    if db.scalar(select(User).where(column == value)) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "IDENTIFIER_TAKEN", "message": "Account already exists"},
        )

    user = User(
        password_hash=hash_password(payload.password),
        display_name=payload.display_name,
        locale="en",
    )
    if kind == "email":
        user.email = value
    else:
        user.phone = value

    db.add(user)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "IDENTIFIER_TAKEN", "message": "Account already exists"},
        ) from exc

    token = _issue_session(db, user)
    db.refresh(user)
    _set_session_cookie(response, token)
    return user


@router.post("/login", response_model=UserResponse)
def login(payload: LoginRequest, response: Response, db: SessionDep) -> User:
    kind, value = _parse_identifier(payload.identifier)
    column = _identifier_column(kind)
    user = db.scalar(select(User).where(column == value))

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_CREDENTIALS", "message": "Invalid credentials"},
        )

    token = _issue_session(db, user)
    db.refresh(user)
    _set_session_cookie(response, token)
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(request: Request, response: Response, db: SessionDep) -> None:
    settings = get_settings()
    token = request.cookies.get(settings.session_cookie_name)
    if token:
        session = db.scalar(
            select(AuthSession).where(
                AuthSession.token_hash == hash_session_token(token)
            )
        )
        if session is not None and session.revoked_at is None:
            session.revoked_at = datetime.now(UTC)
            db.commit()
    response.delete_cookie(settings.session_cookie_name, path="/")


@router.get("/me", response_model=UserResponse)
def me(user: CurrentUser) -> User:
    return user
