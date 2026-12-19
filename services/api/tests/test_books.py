BOOKS = "/api/v1/books"
REGISTER = "/api/v1/auth/register"
LOGOUT = "/api/v1/auth/logout"


def register(client, identifier: str, password: str = "password123"):
    return client.post(REGISTER, json={"identifier": identifier, "password": password})


def create_book(client, title: str, **overrides):
    payload = {"title": title, **overrides}
    return client.post(BOOKS, json=payload)


def test_requires_auth(client):
    assert client.get(BOOKS).status_code == 401
    assert client.post(BOOKS, json={"title": "x"}).status_code == 401


def test_create_and_get_book(client):
    assert register(client, "reader@example.com").status_code == 201
    created = create_book(client, "The Afterimage of Reading", author="K")
    assert created.status_code == 201
    body = created.json()
    assert body["title"] == "The Afterimage of Reading"
    assert body["status"] == "want_to_read"
    assert body["source"] == "manual"

    fetched = client.get(f"{BOOKS}/{body['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["id"] == body["id"]


def test_search_filter_and_sort(client):
    register(client, "shelf@example.com")
    create_book(client, "Pale Fire", author="Nabokov")
    create_book(client, "Pnin", author="Nabokov")
    create_book(client, "The Waves", author="Woolf", status="reading")

    by_title = client.get(BOOKS, params={"q": "pale"}).json()
    assert by_title["total"] == 1
    assert by_title["items"][0]["title"] == "Pale Fire"

    by_author = client.get(BOOKS, params={"q": "nabokov"}).json()
    assert by_author["total"] == 2

    reading = client.get(BOOKS, params={"status": "reading"}).json()
    assert reading["total"] == 1
    assert reading["items"][0]["title"] == "The Waves"

    sorted_titles = [
        item["title"]
        for item in client.get(BOOKS, params={"sort": "title_asc"}).json()["items"]
    ]
    assert sorted_titles == ["Pale Fire", "Pnin", "The Waves"]


def test_pagination(client):
    register(client, "pager@example.com")
    for index in range(3):
        create_book(client, f"Volume {index}")

    first = client.get(BOOKS, params={"page": 1, "page_size": 2}).json()
    assert first["total"] == 3
    assert len(first["items"]) == 2
    assert first["page"] == 1

    second = client.get(BOOKS, params={"page": 2, "page_size": 2}).json()
    assert len(second["items"]) == 1
    assert second["page"] == 2


def test_update_status_sets_timestamps(client):
    register(client, "progress@example.com")
    book = create_book(client, "Slow Reading").json()
    assert book["started_at"] is None

    reading = client.patch(f"{BOOKS}/{book['id']}", json={"status": "reading"})
    assert reading.status_code == 200
    assert reading.json()["status"] == "reading"
    assert reading.json()["started_at"] is not None

    finished = client.patch(f"{BOOKS}/{book['id']}", json={"status": "finished"})
    assert finished.json()["finished_at"] is not None


def test_create_with_status_sets_timestamps(client):
    register(client, "seed@example.com")

    reading = create_book(client, "Started Already", status="reading").json()
    assert reading["started_at"] is not None
    assert reading["finished_at"] is None

    finished = create_book(client, "Finished Already", status="finished").json()
    assert finished["started_at"] is not None
    assert finished["finished_at"] is not None


def test_invalid_status_is_rejected(client):
    register(client, "invalid@example.com")
    book = create_book(client, "Untitled").json()
    response = client.patch(f"{BOOKS}/{book['id']}", json={"status": "bogus"})
    assert response.status_code == 422


def test_books_are_isolated_between_users(client):
    register(client, "alice@example.com")
    book = create_book(client, "Alice Book").json()
    client.post(LOGOUT)

    register(client, "bob@example.com")
    assert client.get(BOOKS).json()["total"] == 0
    assert client.get(f"{BOOKS}/{book['id']}").status_code == 404
    assert client.patch(f"{BOOKS}/{book['id']}", json={"title": "x"}).status_code == 404
    assert client.delete(f"{BOOKS}/{book['id']}").status_code == 404


def test_delete_book(client):
    register(client, "deleter@example.com")
    book = create_book(client, "Temporary").json()

    assert client.delete(f"{BOOKS}/{book['id']}").status_code == 204
    assert client.get(f"{BOOKS}/{book['id']}").status_code == 404
    assert client.get(BOOKS).json()["total"] == 0


def test_archive_returns_book_and_empty_stats(client):
    register(client, "archive@example.com")
    book = create_book(client, "Archived Book", author="Someone").json()

    archive = client.get(f"{BOOKS}/{book['id']}/archive")
    assert archive.status_code == 200
    body = archive.json()
    assert body["book"]["id"] == book["id"]
    assert body["fragments"] == []
    assert body["stats"] == {
        "fragment_count": 0,
        "reading_log_count": 0,
        "connection_count": 0,
    }


def test_delete_book_keeps_fragments_and_reading_logs(client):
    register(client, "preserve@example.com")
    book = create_book(client, "Temporary").json()
    fragment = client.post(
        "/api/v1/fragments",
        json={"kind": "note", "content_text": "kept", "book_id": book["id"]},
    ).json()
    log = client.post(
        f"{BOOKS}/{book['id']}/reading-logs", json={"duration_minutes": 20}
    ).json()

    assert client.delete(f"{BOOKS}/{book['id']}").status_code == 204
    kept = client.get(f"/api/v1/fragments/{fragment['id']}").json()
    assert kept["book_id"] is None
    exported = client.get("/api/v1/me/export").json()
    assert exported["reading_logs"][0]["id"] == log["id"]
    assert exported["reading_logs"][0]["book_id"] is None


def test_patch_rejects_null_required_fields(client):
    register(client, "booknull@example.com")
    book = create_book(client, "Keep").json()
    for field in ("title", "status", "source"):
        response = client.patch(f"{BOOKS}/{book['id']}", json={field: None})
        assert response.status_code == 422, field
        assert response.json()["detail"]["code"] == "INVALID_FIELD"


def test_book_search_escapes_wildcards(client):
    register(client, "bookescape@example.com")
    create_book(client, "100% Pure")
    create_book(client, "Plain")
    assert client.get(BOOKS, params={"q": "%"}).json()["total"] == 1
