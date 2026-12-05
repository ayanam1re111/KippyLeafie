import pytest
from fastapi import HTTPException

from app.api.v1.routes import health


def test_live_health_check() -> None:
    response = health.live()

    assert response.model_dump() == {"status": "ok", "service": "kippyleafie-api"}


def test_ready_health_check_when_database_is_available(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(health, "check_database_connection", lambda: True)

    response = health.ready()

    assert response.status == "ok"


def test_ready_health_check_when_database_is_unavailable(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(health, "check_database_connection", lambda: False)

    with pytest.raises(HTTPException) as exception:
        health.ready()

    assert exception.value.status_code == 503
    assert exception.value.detail["code"] == "DATABASE_UNAVAILABLE"

