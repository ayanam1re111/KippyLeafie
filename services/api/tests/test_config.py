import pytest

from app.core.config import Settings


def test_cors_origins_accepts_comma_separated_environment_value(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv(
        "KIPPY_CORS_ORIGINS",
        "http://localhost:5173,http://localhost:4173",
    )

    settings = Settings(_env_file=None)

    assert settings.cors_origins == [
        "http://localhost:5173",
        "http://localhost:4173",
    ]
