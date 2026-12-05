"""OpenAI-compatible LLM adapter.

The provider is selected through server-side environment variables only
(``KIPPY_LLM_API_KEY`` / ``KIPPY_LLM_BASE_URL`` / ``KIPPY_LLM_MODEL``).
Keys never reach the browser and are never logged.
"""

import json
from collections.abc import AsyncIterator

import httpx

from app.core.config import get_settings


class LLMError(RuntimeError):
    """Raised when the upstream provider fails or is not configured."""


def llm_available() -> bool:
    return bool(get_settings().llm_api_key.strip())


def _headers(api_key: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }


def _url() -> str:
    base = get_settings().llm_base_url.rstrip("/")
    return f"{base}/chat/completions"


def _payload(messages: list[dict], stream: bool) -> dict:
    settings = get_settings()
    return {
        "model": settings.llm_model,
        "messages": messages,
        "stream": stream,
        "temperature": 0.3,
    }


async def stream_chat(messages: list[dict]) -> AsyncIterator[str]:
    settings = get_settings()
    if not llm_available():
        raise LLMError("AI is not configured")

    async with httpx.AsyncClient(timeout=settings.llm_timeout_seconds) as client:
        async with client.stream(
            "POST",
            _url(),
            headers=_headers(settings.llm_api_key),
            json=_payload(messages, stream=True),
        ) as response:
            if response.status_code >= 400:
                await response.aread()
                raise LLMError(f"Upstream provider returned {response.status_code}")

            async for line in response.aiter_lines():
                if not line.startswith("data:"):
                    continue
                data = line[5:].strip()
                if not data:
                    continue
                if data == "[DONE]":
                    break
                try:
                    event = json.loads(data)
                except json.JSONDecodeError:
                    continue
                choices = event.get("choices") or []
                if not choices:
                    continue
                delta = choices[0].get("delta") or {}
                content = delta.get("content")
                if content:
                    yield content


def complete_chat(messages: list[dict]) -> str:
    settings = get_settings()
    if not llm_available():
        raise LLMError("AI is not configured")

    with httpx.Client(timeout=settings.llm_timeout_seconds) as client:
        response = client.post(
            _url(),
            headers=_headers(settings.llm_api_key),
            json=_payload(messages, stream=False),
        )
    if response.status_code >= 400:
        raise LLMError(f"Upstream provider returned {response.status_code}")

    body = response.json()
    choices = body.get("choices") or []
    if not choices:
        raise LLMError("Upstream provider returned no choices")
    return (choices[0].get("message") or {}).get("content") or ""
