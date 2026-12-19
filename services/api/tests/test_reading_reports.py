from datetime import UTC, datetime

from app.services import llm

BOOKS = "/api/v1/books"
FRAGMENTS = "/api/v1/fragments"
REPORTS = "/api/v1/reports"
REGISTER = "/api/v1/auth/register"
LOGOUT = "/api/v1/auth/logout"
EXPORT = "/api/v1/me/export"


def register(client, identifier: str, password: str = "password123"):
    return client.post(REGISTER, json={"identifier": identifier, "password": password})


def test_reading_logs_crud(client):
    register(client, "reading@example.com")
    book = client.post(BOOKS, json={"title": "The Waves"}).json()

    created = client.post(
        f"{BOOKS}/{book['id']}/reading-logs",
        json={
            "duration_minutes": 30,
            "progress_page": 12,
            "note": "evening read",
        },
    )
    assert created.status_code == 201
    log = created.json()
    assert log["duration_minutes"] == 30

    listed = client.get(f"{BOOKS}/{book['id']}/reading-logs").json()
    assert len(listed) == 1

    updated = client.patch(
        f"/api/v1/reading-logs/{log['id']}", json={"duration_minutes": 45}
    )
    assert updated.json()["duration_minutes"] == 45

    invalid = client.post(
        f"{BOOKS}/{book['id']}/reading-logs", json={"progress_percent": 150}
    )
    assert invalid.status_code == 422

    assert client.delete(f"/api/v1/reading-logs/{log['id']}").status_code == 204
    assert client.get(f"{BOOKS}/{book['id']}/reading-logs").json() == []


def test_report_metrics_and_snapshots(client, monkeypatch):
    monkeypatch.setattr(llm, "llm_available", lambda: False)
    register(client, "report@example.com")
    book = client.post(BOOKS, json={"title": "Invisible Cities"}).json()
    client.post(
        f"{BOOKS}/{book['id']}/reading-logs", json={"duration_minutes": 30}
    )
    client.post(f"{BOOKS}/{book['id']}/reading-logs", json={"note": "no duration"})
    client.post(
        FRAGMENTS,
        json={
            "kind": "note",
            "content_text": "A note about attention.",
            "tags": ["attention", "process"],
            "book_id": book["id"],
        },
    )
    client.patch(f"{BOOKS}/{book['id']}", json={"status": "finished"})

    response = client.get(REPORTS, params={"period": "month"})
    assert response.status_code == 200
    report = response.json()
    metrics = report["metrics"]
    assert report["period_key"] == datetime.now(UTC).strftime("%Y-%m")
    assert metrics["books_added"] == 1
    assert metrics["books_finished"] == 1
    assert metrics["reading_log_count"] == 2
    assert metrics["reading_minutes"] == 30
    assert metrics["fragment_count"] == 1
    assert metrics["fragments_by_kind"] == {"note": 1}
    assert metrics["tag_distribution"][0] == {"tag": "attention", "count": 1}
    assert report["insights"] == []
    assert report["ai_available"] is False
    assert report["snapshot"] is None

    generated = client.post(REPORTS + "/generate", params={"period": "month"})
    assert generated.status_code == 200
    assert generated.json()["snapshot"]["version"] == 1

    second = client.post(REPORTS + "/generate", params={"period": "month"})
    assert second.json()["snapshot"]["version"] == 2

    year = client.get(REPORTS, params={"period": "year"}).json()
    assert year["period_key"] == datetime.now(UTC).strftime("%Y")
    assert len(year["metrics"]["timeline"]) == 12


def test_report_without_durations_is_unrecorded(client, monkeypatch):
    monkeypatch.setattr(llm, "llm_available", lambda: False)
    register(client, "noduration@example.com")
    book = client.post(BOOKS, json={"title": "Quiet Book"}).json()
    client.post(f"{BOOKS}/{book['id']}/reading-logs", json={"note": "read a little"})

    report = client.get(REPORTS, params={"period": "month"}).json()
    assert report["metrics"]["reading_log_count"] == 1
    assert report["metrics"]["reading_minutes"] is None


def test_report_invalid_period(client):
    register(client, "badperiod@example.com")
    response = client.get(REPORTS, params={"period": "month", "date": "2026-13"})
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "INVALID_PERIOD"


def test_report_is_isolated(client, monkeypatch):
    monkeypatch.setattr(llm, "llm_available", lambda: False)
    register(client, "report-a@example.com")
    client.post(BOOKS, json={"title": "Private Book"})
    client.post(LOGOUT)

    register(client, "report-b@example.com")
    report = client.get(REPORTS, params={"period": "month"}).json()
    assert report["metrics"]["books_added"] == 0
    assert report["metrics"]["fragment_count"] == 0


def test_profile_update_and_export(client):
    register(client, "export@example.com")
    book = client.post(BOOKS, json={"title": "The Waves"}).json()
    client.post(FRAGMENTS, json={"kind": "note", "content_text": "a thought"})

    updated = client.patch("/api/v1/me", json={"locale": "zh-CN", "display_name": "K"})
    assert updated.status_code == 200
    assert updated.json()["locale"] == "zh-CN"

    exported = client.get(EXPORT).json()
    assert exported["user"]["locale"] == "zh-CN"
    assert len(exported["books"]) == 1
    assert exported["books"][0]["id"] == book["id"]
    assert len(exported["fragments"]) == 1


def test_reading_log_date_defaults(client):
    register(client, "logdate@example.com")
    book = client.post(BOOKS, json={"title": "Dated"}).json()
    created = client.post(
        f"{BOOKS}/{book['id']}/reading-logs", json={"date": None, "note": "today"}
    )
    assert created.status_code == 201
    assert created.json()["date"] == datetime.now(UTC).date().isoformat()

    log_id = created.json()["id"]
    rejected = client.patch(f"/api/v1/reading-logs/{log_id}", json={"date": None})
    assert rejected.status_code == 422
    assert rejected.json()["detail"]["code"] == "INVALID_FIELD"


def test_report_rejects_loose_period_formats(client):
    register(client, "looseperiod@example.com")
    for value in ("2026-1", "26-01", "2026-00", "year"):
        response = client.get(REPORTS, params={"period": "month", "date": value})
        assert response.status_code == 422, value
    for value in ("26", "2026-01"):
        response = client.get(REPORTS, params={"period": "year", "date": value})
        assert response.status_code == 422, value


def test_export_skips_deleted_fragments_and_rejects_null_locale(client):
    register(client, "exportedge@example.com")
    kept = client.post(FRAGMENTS, json={"kind": "note", "content_text": "kept"}).json()
    gone = client.post(FRAGMENTS, json={"kind": "note", "content_text": "gone"}).json()
    client.delete(f"{FRAGMENTS}/{gone['id']}")

    exported = client.get(EXPORT).json()
    assert [fragment["id"] for fragment in exported["fragments"]] == [kept["id"]]

    rejected = client.patch("/api/v1/me", json={"locale": None})
    assert rejected.status_code == 422
    assert rejected.json()["detail"]["code"] == "INVALID_FIELD"


def test_validation_errors_are_structured(client):
    register(client, "valid@example.com")
    response = client.post(BOOKS, json={"title": ""})
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert detail["code"] == "VALIDATION_ERROR"
    assert "title" in detail["message"]
