REGISTER = "/api/v1/auth/register"
LOGIN = "/api/v1/auth/login"
LOGOUT = "/api/v1/auth/logout"
ME = "/api/v1/auth/me"


def register(client, identifier: str, password: str = "password123"):
    return client.post(REGISTER, json={"identifier": identifier, "password": password})


def test_register_email_and_me(client):
    response = register(client, "reader@example.com")
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "reader@example.com"
    assert body["phone"] is None

    me = client.get(ME)
    assert me.status_code == 200
    assert me.json()["id"] == body["id"]


def test_register_phone_is_normalized(client):
    response = register(client, "+86 138-0000-0000")
    assert response.status_code == 201
    body = response.json()
    assert body["phone"] == "+8613800000000"
    assert body["email"] is None


def test_duplicate_identifier_is_conflict(client):
    assert register(client, "dup@example.com").status_code == 201
    duplicate = register(client, "DUP@example.com")
    assert duplicate.status_code == 409
    assert duplicate.json()["detail"]["code"] == "IDENTIFIER_TAKEN"


def test_invalid_identifier_is_rejected(client):
    response = register(client, "not-an-identifier")
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "INVALID_IDENTIFIER"


def test_short_password_is_rejected(client):
    response = client.post(
        REGISTER, json={"identifier": "short@example.com", "password": "short"}
    )
    assert response.status_code == 422


def test_wrong_password_is_unauthorized(client):
    assert register(client, "wrong@example.com").status_code == 201
    client.post(LOGOUT)
    response = client.post(
        LOGIN, json={"identifier": "wrong@example.com", "password": "nope-nope"}
    )
    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "INVALID_CREDENTIALS"


def test_logout_then_login_restores_session(client):
    first = register(client, "cycle@example.com")
    user_id = first.json()["id"]

    assert client.post(LOGOUT).status_code == 204
    assert client.get(ME).status_code == 401

    login = client.post(
        LOGIN, json={"identifier": "cycle@example.com", "password": "password123"}
    )
    assert login.status_code == 200
    assert login.json()["id"] == user_id
    assert client.get(ME).json()["id"] == user_id


def test_unauthenticated_me_is_rejected(client):
    response = client.get(ME)
    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "UNAUTHENTICATED"


def test_users_are_isolated(client):
    alice = register(client, "alice@example.com").json()
    bob = register(client, "bob@example.com").json()
    assert alice["id"] != bob["id"]

    assert client.get(ME).json()["id"] == bob["id"]

    client.post(LOGOUT)
    client.post(
        LOGIN, json={"identifier": "alice@example.com", "password": "password123"}
    )
    assert client.get(ME).json()["id"] == alice["id"]
