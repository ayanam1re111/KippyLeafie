CONNECTIONS = "/api/v1/connections"
FRAGMENTS = "/api/v1/fragments"
BOOKS = "/api/v1/books"
DECK = "/api/v1/deck"
SEARCH = "/api/v1/search"
REGISTER = "/api/v1/auth/register"
LOGOUT = "/api/v1/auth/logout"


def register(client, identifier: str, password: str = "password123"):
    return client.post(REGISTER, json={"identifier": identifier, "password": password})


def create_fragment(client, **payload):
    return client.post(FRAGMENTS, json=payload)


def test_connections_require_auth(client):
    missing = "00000000-0000-0000-0000-000000000000"
    assert client.get(f"{FRAGMENTS}/{missing}/connections").status_code == 401
    payload = {
        "from_fragment_id": missing,
        "to_fragment_id": "00000000-0000-0000-0000-000000000001",
    }
    assert client.post(CONNECTIONS, json=payload).status_code == 401


def test_connection_lifecycle(client):
    register(client, "connect@example.com")
    first = create_fragment(client, kind="note", content_text="attention").json()
    second = create_fragment(client, kind="note", content_text="care").json()

    created = client.post(
        CONNECTIONS,
        json={
            "from_fragment_id": first["id"],
            "to_fragment_id": second["id"],
            "explanation": "Both circle around attention.",
        },
    )
    assert created.status_code == 201
    connection = created.json()
    assert connection["status"] == "confirmed"
    assert connection["origin"] == "manual"

    duplicate = client.post(
        CONNECTIONS,
        json={"from_fragment_id": first["id"], "to_fragment_id": second["id"]},
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["detail"]["code"] == "CONNECTION_EXISTS"

    reversed_pair = client.post(
        CONNECTIONS,
        json={"from_fragment_id": second["id"], "to_fragment_id": first["id"]},
    )
    assert reversed_pair.status_code == 409

    listed = client.get(f"{FRAGMENTS}/{first['id']}/connections")
    assert listed.status_code == 200
    items = listed.json()
    assert len(items) == 1
    assert items[0]["other_fragment"]["id"] == second["id"]

    dismissed = client.patch(
        f"{CONNECTIONS}/{connection['id']}", json={"status": "dismissed"}
    )
    assert dismissed.status_code == 200
    assert dismissed.json()["status"] == "dismissed"

    confirmed_only = client.get(
        f"{FRAGMENTS}/{first['id']}/connections", params={"status": "confirmed"}
    )
    assert confirmed_only.json() == []


def test_connection_validation_and_isolation(client):
    register(client, "own@example.com")
    first = create_fragment(client, kind="note", content_text="one").json()
    second = create_fragment(client, kind="note", content_text="two").json()

    same = client.post(
        CONNECTIONS,
        json={"from_fragment_id": first["id"], "to_fragment_id": first["id"]},
    )
    assert same.status_code == 422
    assert same.json()["detail"]["code"] == "SAME_FRAGMENT"

    client.post(LOGOUT)
    register(client, "other@example.com")
    foreign = client.post(
        CONNECTIONS,
        json={"from_fragment_id": first["id"], "to_fragment_id": second["id"]},
    )
    assert foreign.status_code == 404
    assert client.get(f"{FRAGMENTS}/{first['id']}/connections").status_code == 404


def test_deck_context_and_connections(client):
    register(client, "deck@example.com")
    book = client.post(BOOKS, json={"title": "Invisible Cities"}).json()
    first = create_fragment(
        client,
        kind="highlight",
        excerpt_text="Cities made of memory.",
        book_id=book["id"],
    ).json()
    second = create_fragment(client, kind="note", content_text="A note about cities.").json()
    third = create_fragment(client, kind="thought", content_text="An unrelated thought.").json()
    client.post(
        CONNECTIONS,
        json={"from_fragment_id": first["id"], "to_fragment_id": second["id"]},
    )

    focused = client.get(DECK, params={"focus": first["id"]}).json()
    assert focused["focus_fragment_id"] == first["id"]
    assert focused["fragments"][0]["id"] == first["id"]
    ids = {fragment["id"] for fragment in focused["fragments"]}
    assert {first["id"], second["id"]} <= ids
    assert third["id"] not in ids
    assert len(focused["connections"]) == 1

    threaded = client.get(DECK, params={"thread_id": first["id"]}).json()
    threaded_ids = {fragment["id"] for fragment in threaded["fragments"]}
    assert threaded_ids == {first["id"], second["id"]}

    by_book = client.get(DECK, params={"scope": "book", "book_id": book["id"]}).json()
    assert [fragment["id"] for fragment in by_book["fragments"]] == [first["id"]]

    all_cards = client.get(DECK).json()
    assert len(all_cards["fragments"]) == 3


def test_deck_rejects_foreign_focus(client):
    register(client, "deck-a@example.com")
    fragment = create_fragment(client, kind="note", content_text="private").json()
    client.post(LOGOUT)

    register(client, "deck-b@example.com")
    assert client.get(DECK, params={"focus": fragment["id"]}).status_code == 404
    assert client.get(DECK, params={"thread_id": fragment["id"]}).status_code == 404


def test_search_groups_books_and_fragments(client):
    register(client, "search@example.com")
    book = client.post(
        BOOKS, json={"title": "Invisible Cities", "author": "Italo Calvino"}
    ).json()
    create_fragment(
        client,
        kind="highlight",
        excerpt_text="Cities made of memory.",
        book_id=book["id"],
    )
    create_fragment(client, kind="note", content_text="A note about attention.")

    result = client.get(SEARCH, params={"q": "cities"}).json()
    assert result["query"] == "cities"
    assert len(result["books"]) == 1
    assert result["books"][0]["title"] == "Invisible Cities"
    assert len(result["fragments"]) == 1
    assert result["fragments"][0]["book_title"] == "Invisible Cities"

    empty = client.get(SEARCH, params={"q": "zzzz"}).json()
    assert empty["books"] == []
    assert empty["fragments"] == []

    client.post(LOGOUT)
    register(client, "search-other@example.com")
    isolated = client.get(SEARCH, params={"q": "cities"}).json()
    assert isolated["books"] == []
    assert isolated["fragments"] == []
