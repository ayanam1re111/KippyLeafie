HOME = "/api/v1/home/batches"
FRAGMENTS = "/api/v1/fragments"
REGISTER = "/api/v1/auth/register"


def register(client, identifier: str, password: str = "password123"):
    return client.post(REGISTER, json={"identifier": identifier, "password": password})


def create_fragment(client, **payload):
    return client.post(FRAGMENTS, json=payload)


def test_requires_auth(client):
    assert client.get(f"{HOME}/current").status_code == 401
    assert client.post(f"{HOME}/next").status_code == 401
    pin_url = f"{FRAGMENTS}/00000000-0000-0000-0000-000000000000/pin"
    assert client.post(pin_url, json={}).status_code == 401


def test_current_batch_is_created_once_and_stable(client):
    register(client, "home@example.com")
    for index in range(3):
        create_fragment(client, kind="note", content_text=f"fragment {index}")

    first = client.get(f"{HOME}/current")
    assert first.status_code == 200
    body = first.json()
    assert body["batch_no"] == 1
    assert len(body["fragments"]) == 3
    ids = [fragment["id"] for fragment in body["fragments"]]

    again = client.get(f"{HOME}/current")
    assert again.json()["id"] == body["id"]
    assert [fragment["id"] for fragment in again.json()["fragments"]] == ids


def test_next_batch_increments_and_marks_surfaced(client):
    register(client, "nextbatch@example.com")
    fragment = create_fragment(client, kind="note", content_text="a thought").json()

    batch = client.post(f"{HOME}/next").json()
    assert batch["batch_no"] == 1
    assert fragment["id"] in batch["fragment_ids"]

    surfaced = client.get(f"{FRAGMENTS}/{fragment['id']}").json()
    assert surfaced["last_surfaced_at"] is not None

    second = client.post(f"{HOME}/next").json()
    assert second["batch_no"] == 2


def test_pinned_fragment_stays_in_rotation(client):
    register(client, "pin@example.com")
    fragment = create_fragment(client, kind="note", content_text="keep me close").json()

    pinned = client.post(f"{FRAGMENTS}/{fragment['id']}/pin", json={"pinned": True})
    assert pinned.status_code == 200
    assert pinned.json()["is_pinned"] is True

    unpinned = client.post(f"{FRAGMENTS}/{fragment['id']}/pin", json={"pinned": False})
    assert unpinned.json()["is_pinned"] is False


def test_snoozed_fragment_leaves_batches_and_returns(client):
    register(client, "snooze@example.com")
    fragment = create_fragment(client, kind="note", content_text="hide for now").json()

    snoozed = client.post(f"{FRAGMENTS}/{fragment['id']}/snooze", json={"days": 30})
    assert snoozed.status_code == 200
    assert snoozed.json()["snoozed_until"] is not None

    hidden_batch = client.post(f"{HOME}/next").json()
    assert fragment["id"] not in hidden_batch["fragment_ids"]

    restored = client.delete(f"{FRAGMENTS}/{fragment['id']}/snooze")
    assert restored.status_code == 200
    assert restored.json()["snoozed_until"] is None

    visible_batch = client.post(f"{HOME}/next").json()
    assert fragment["id"] in visible_batch["fragment_ids"]


def test_batches_are_isolated_between_users(client):
    register(client, "alice-home@example.com")
    alice_fragment = create_fragment(client, kind="note", content_text="alice").json()
    client.get(f"{HOME}/current")
    client.post("/api/v1/auth/logout")

    register(client, "bob-home@example.com")
    bob_batch = client.get(f"{HOME}/current").json()
    assert bob_batch["batch_no"] == 1
    assert bob_batch["fragments"] == []
    assert alice_fragment["id"] not in bob_batch["fragment_ids"]


def test_snoozed_endpoint_lists_hidden_fragments(client):
    register(client, "snoozelist@example.com")
    fragment = create_fragment(client, kind="note", content_text="later").json()
    assert client.get("/api/v1/home/snoozed").json() == []

    client.post(f"{FRAGMENTS}/{fragment['id']}/snooze", json={"days": 30})
    listed = client.get("/api/v1/home/snoozed").json()
    assert [item["id"] for item in listed] == [fragment["id"]]

    client.delete(f"{FRAGMENTS}/{fragment['id']}/snooze")
    assert client.get("/api/v1/home/snoozed").json() == []


def test_current_batch_regenerates_after_all_snoozed(client):
    register(client, "regen@example.com")
    fragment = create_fragment(client, kind="note", content_text="only one").json()
    first = client.get(f"{HOME}/current").json()
    assert fragment["id"] in first["fragment_ids"]

    client.post(f"{FRAGMENTS}/{fragment['id']}/snooze", json={"days": 30})
    second = create_fragment(client, kind="note", content_text="second").json()
    regenerated = client.get(f"{HOME}/current").json()
    assert regenerated["id"] != first["id"]
    assert [item["id"] for item in regenerated["fragments"]] == [second["id"]]


def test_current_batch_without_fragments_is_not_persisted(client):
    register(client, "empty@example.com")
    empty = client.get(f"{HOME}/current").json()
    assert empty["fragments"] == []

    fragment = create_fragment(client, kind="note", content_text="arriving").json()
    after = client.get(f"{HOME}/current").json()
    assert after["batch_no"] == 1
    assert fragment["id"] in after["fragment_ids"]
