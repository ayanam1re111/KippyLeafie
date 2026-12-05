from typing import Literal

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from app.db.session import check_database_connection

router = APIRouter()


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str = "kippyleafie-api"


@router.get("/live", response_model=HealthResponse)
def live() -> HealthResponse:
    """Confirm that the API process can serve requests."""
    return HealthResponse()


@router.get("/ready", response_model=HealthResponse)
def ready() -> HealthResponse:
    """Confirm that required infrastructure is reachable."""
    if not check_database_connection():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "DATABASE_UNAVAILABLE", "message": "Database is unavailable"},
        )
    return HealthResponse()

