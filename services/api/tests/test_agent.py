from app.services import llm

AGENT = "/api/v1/agent/conversations"
FRAGMENTS = "/api/v1/fragments"
REGISTER = "/api/v1/auth/register"
LOGOUT = "/api/v1/auth/logout"


def register(client, identifier: str, password: str = "password123"):
    return client.post(REGISTER, json={"identifier": identifier, "password": password})


def test_requires_auth(client):
    assert client.get(AGENT).status_code == 401
    assert client.post(AGENT, json={}).status_code == 401


def test_conversation_lifecycle_and_isolation(client):
    register(client, "agent-a@example.com")
    created = client.post(AGENT, json={})
    assert created.status_code == 201
    conversation = created.json()
    assert conversation["title"] is None

    listed = client.get(AGENT).json()
    assert len(listed) == 1

    detail = client.get(f"{AGENT}/{conversation['id']}").json()
    assert detail["messages"] == []

    client.post(LOGOUT)
    register(client, "agent-b@example.com")
    assert client.get(AGENT).json() == []
    assert client.get(f"{AGENT}/{conversation['id']}").status_code == 404
    assert client.post(
        f"{AGENT}/{conversation['id']}/messages", json={"content": "hello"}
    ).status_code == 404


def test_message_requires_ai_configuration(client, monkeypatch):
    monkeypatch.setattr(llm, "llm_available", lambda: False)
    register(client, "agent-unconfigured@example.com")
    conversation = client.post(AGENT, json={}).json()

    response = client.post(
        f"{AGENT}/{conversation['id']}/messages",
        json={"content": "What did I write about attention?"},
    )
    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "AI_NOT_CONFIGURED"

    detail = client.get(f"{AGENT}/{conversation['id']}").json()
    assert detail["messages"] == []


def test_streaming_answer_is_persisted_with_citations(client, monkeypatch):
    register(client, "agent-stream@example.com")
    fragment = client.post(
        FRAGMENTS,
        json={"kind": "note", "content_text": "Attention is a form of care."},
    ).json()
    conversation = client.post(AGENT, json={}).json()

    monkeypatch.setattr(llm, "llm_available", lambda: True)

    async def fake_stream(messages):
        assert any("Attention is a form of care." in str(message) for message in messages)
        yield "Attention "
        yield "keeps returning."

    monkeypatch.setattr(llm, "stream_chat", fake_stream)

    response = client.post(
        f"{AGENT}/{conversation['id']}/messages",
        json={"content": "What connects attention and care?"},
    )
    assert response.status_code == 200
    assert "event: tool" in response.text
    assert "event: citations" in response.text
    assert "event: message" in response.text
    assert "Attention " in response.text
    assert "event: done" in response.text

    detail = client.get(f"{AGENT}/{conversation['id']}").json()
    assert detail["title"] == "What connects attention and care?"
    assert [message["role"] for message in detail["messages"]] == ["user", "assistant"]
    assistant = detail["messages"][1]
    assert assistant["content"] == "Attention keeps returning."
    assert assistant["status"] == "complete"
    assert assistant["citations"][0]["fragment_id"] == fragment["id"]
    assert assistant["tool_summary"] == {"name": "search_archive", "count": 1}
