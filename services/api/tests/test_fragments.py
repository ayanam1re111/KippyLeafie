FRAGMENTS = "/api/v1/fragments"
BOOKS = "/api/v1/books"
REGISTER = "/api/v1/auth/register"
LOGOUT = "/api/v1/auth/logout"


def register(client, identifier: str, password: str = "password123"):
    return client.post(REGISTER, json={"identifier": identifier, "password": password})


def create_fragment(client, **payload):
    return client.post(FRAGMENTS, json=payload)


def create_book(client, title: str):
    return client.post(BOOKS, json={"title": title})


def test_requires_auth(client):
    assert client.get(FRAGMENTS).status_code == 401
    assert client.post(FRAGMENTS, json={"kind": "note", "content_text": "x"}).status_code == 401


def test_create_note_fragment(client):
    register(client, "note@example.com")
    response = create_fragment(
        client,
        kind="note",
        content_text="Attention is a way of staying with something.",
        title="On attention",
        tags=["attention", "process"],
    )
    assert response.status_code == 201
    body = response.json()
    assert body["kind"] == "note"
    assert body["content_text"].startswith("Attention")
    assert body["tags"] == ["attention", "process"]
    assert body["is_pinned"] is False

    fetched = client.get(f"{FRAGMENTS}/{body['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["id"] == body["id"]


def test_highlight_requires_excerpt(client):
    register(client, "highlight@example.com")

    missing = create_fragment(client, kind="highlight", content_text="my note")
    assert missing.status_code == 422
    assert missing.json()["detail"]["code"] == "INVALID_FRAGMENT_BODY"

    ok = create_fragment(
        client,
        kind="highlight",
        excerpt_text="A city can hold several versions of the person walking through it.",
        content_text="This line keeps returning.",
        page=42,
    )
    assert ok.status_code == 201
    assert ok.json()["page"] == 42


def test_non_highlight_kinds_require_content(client):
    register(client, "kinds@example.com")
    for kind in ("note", "reflection", "thought"):
        response = create_fragment(client, kind=kind, excerpt_text="only excerpt")
        assert response.status_code == 422, kind
        assert response.json()["detail"]["code"] == "INVALID_FRAGMENT_BODY"


def test_book_link_must_be_owned(client):
    register(client, "owner@example.com")
    book = create_book(client, "Owned Book").json()
    client.post(LOGOUT)
    register(client, "other@example.com")

    foreign = create_fragment(client, kind="note", content_text="linked", book_id=book["id"])
    assert foreign.status_code == 404
    assert foreign.json()["detail"]["code"] == "BOOK_NOT_FOUND"

    own = create_book(client, "My Book").json()
    linked = create_fragment(client, kind="note", content_text="linked", book_id=own["id"])
    assert linked.status_code == 201
    assert linked.json()["book_id"] == own["id"]


def test_list_filters_search_and_pagination(client):
    register(client, "list@example.com")
    book = create_book(client, "Invisible Cities").json()
    create_fragment(
        client, kind="highlight", excerpt_text="Cities made of memory.", book_id=book["id"]
    )
    create_fragment(client, kind="note", content_text="A note about attention.")
    create_fragment(client, kind="thought", content_text="An independent thought.")

    assert client.get(FRAGMENTS).json()["total"] == 3

    highlights = client.get(FRAGMENTS, params={"kind": "highlight"}).json()
    assert highlights["total"] == 1
    assert highlights["items"][0]["excerpt_text"].startswith("Cities")

    by_book = client.get(FRAGMENTS, params={"book_id": book["id"]}).json()
    assert by_book["total"] == 1

    searched = client.get(FRAGMENTS, params={"q": "attention"}).json()
    assert searched["total"] == 1

    first_page = client.get(FRAGMENTS, params={"page": 1, "page_size": 2}).json()
    assert len(first_page["items"]) == 2
    assert first_page["total"] == 3


def test_update_validates_merged_body(client):
    register(client, "update@example.com")
    fragment = create_fragment(client, kind="note", content_text="original").json()

    renamed = client.patch(
        f"{FRAGMENTS}/{fragment['id']}",
        json={"title": "New title", "is_pinned": True},
    )
    assert renamed.status_code == 200
    assert renamed.json()["title"] == "New title"
    assert renamed.json()["is_pinned"] is True

    switch = client.patch(f"{FRAGMENTS}/{fragment['id']}", json={"kind": "highlight"})
    assert switch.status_code == 422
    assert switch.json()["detail"]["code"] == "INVALID_FRAGMENT_BODY"


def test_delete_is_soft_and_hides_fragment(client):
    register(client, "delete@example.com")
    book = create_book(client, "Archive Book").json()
    fragment = create_fragment(
        client, kind="note", content_text="to delete", book_id=book["id"]
    ).json()

    assert client.delete(f"{FRAGMENTS}/{fragment['id']}").status_code == 204
    assert client.get(f"{FRAGMENTS}/{fragment['id']}").status_code == 404
    assert client.get(FRAGMENTS).json()["total"] == 0

    archive = client.get(f"{BOOKS}/{book['id']}/archive").json()
    assert archive["fragments"] == []
    assert archive["stats"]["fragment_count"] == 0


def test_fragments_are_isolated_between_users(client):
    register(client, "alice@example.com")
    fragment = create_fragment(client, kind="note", content_text="alice note").json()
    client.post(LOGOUT)

    register(client, "bob@example.com")
    assert client.get(FRAGMENTS).json()["total"] == 0
    assert client.get(f"{FRAGMENTS}/{fragment['id']}").status_code == 404
    assert client.patch(f"{FRAGMENTS}/{fragment['id']}", json={"title": "x"}).status_code == 404
    assert client.delete(f"{FRAGMENTS}/{fragment['id']}").status_code == 404


def test_book_archive_includes_fragments_and_stats(client):
    register(client, "archive@example.com")
    book = create_book(client, "The Waves").json()
    create_fragment(
        client, kind="highlight", excerpt_text="The wave broke.", book_id=book["id"], page=12
    )

    archive = client.get(f"{BOOKS}/{book['id']}/archive").json()
    assert len(archive["fragments"]) == 1
    assert archive["fragments"][0]["page"] == 12
    assert archive["stats"]["fragment_count"] == 1


def test_search_escapes_like_wildcards(client):
    register(client, "escape@example.com")
    create_fragment(client, kind="note", content_text="100% attention")
    create_fragment(client, kind="note", content_text="plain note")

    assert client.get(FRAGMENTS, params={"q": "%"}).json()["total"] == 1
    assert client.get(FRAGMENTS, params={"q": "_"}).json()["total"] == 0


def test_update_rejects_null_required_fields(client):
    register(client, "nulls@example.com")
    fragment = create_fragment(client, kind="note", content_text="stay").json()
    for field in ("kind", "tags", "include_in_ai", "is_pinned"):
        response = client.patch(f"{FRAGMENTS}/{fragment['id']}", json={field: None})
        assert response.status_code == 422, field
        assert response.json()["detail"]["code"] == "INVALID_FIELD"


def test_delete_removes_connections(client):
    register(client, "delconn@example.com")
    first = create_fragment(client, kind="note", content_text="one").json()
    second = create_fragment(client, kind="note", content_text="two").json()
    client.post(
        "/api/v1/connections",
        json={"from_fragment_id": first["id"], "to_fragment_id": second["id"]},
    )

    assert client.delete(f"{FRAGMENTS}/{first['id']}").status_code == 204
    assert client.get(f"{FRAGMENTS}/{second['id']}/connections").json() == []
    assert client.get("/api/v1/deck", params={"focus": second["id"]}).json()["connections"] == []


def test_archive_connection_count_filters_status_and_deleted(client):
    register(client, "conncount@example.com")
    book = create_book(client, "Connected").json()
    anchor = create_fragment(
        client, kind="note", content_text="anchor", book_id=book["id"]
    ).json()
    other = create_fragment(client, kind="note", content_text="other").json()
    third = create_fragment(client, kind="note", content_text="third").json()
    kept = client.post(
        "/api/v1/connections",
        json={"from_fragment_id": anchor["id"], "to_fragment_id": other["id"]},
    ).json()
    client.post(
        "/api/v1/connections",
        json={"from_fragment_id": anchor["id"], "to_fragment_id": third["id"]},
    )
    client.patch(f"/api/v1/connections/{kept['id']}", json={"status": "dismissed"})

    archive = client.get(f"{BOOKS}/{book['id']}/archive").json()
    assert archive["stats"]["connection_count"] == 1

    client.delete(f"{FRAGMENTS}/{third['id']}")
    archive = client.get(f"{BOOKS}/{book['id']}/archive").json()
    assert archive["stats"]["connection_count"] == 0
