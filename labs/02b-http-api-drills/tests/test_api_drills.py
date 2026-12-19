r"""Offline pytest suite for Lab 02B: 8 Progressive HTTP & LLM API Drills.

Uses `httpx.MockTransport` so every test executes REAL `httpx` client calls
completely offline in < 0.5 seconds with zero API keys required!

Run from repo root:
    .\.venv\Scripts\pytest labs/02b-http-api-drills -v
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import httpx
import pytest

LAB_DIR = Path(__file__).resolve().parent.parent
if str(LAB_DIR) not in sys.path:
    sys.path.insert(0, str(LAB_DIR))

from drills import (
    APIError,
    RateLimitError,
    call_chat_completion,
    create_resource,
    fetch_all_pages,
    fetch_json,
    fetch_or_none,
    fetch_with_bearer_auth,
    read_sse_stream,
    request_with_retry,
)


def _mock_client(handler) -> httpx.Client:
    return httpx.Client(transport=httpx.MockTransport(handler))


# ---------------------------------------------------------------------------
# Drill 1: Basic GET + query params
# ---------------------------------------------------------------------------
def test_drill_1_fetch_json_passes_params_and_parses_body():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "GET"
        assert request.url.params["city"] == "Lagos"
        return httpx.Response(200, json={"city": "Lagos", "temp_c": 31})

    with _mock_client(handler) as client:
        data = fetch_json(client, "https://api.example.com/weather", params={"city": "Lagos"})
        assert data == {"city": "Lagos", "temp_c": 31}


# ---------------------------------------------------------------------------
# Drill 2: Bearer token auth
# ---------------------------------------------------------------------------
def test_drill_2_bearer_auth_header_and_401_handling():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.headers.get("Authorization") != "Bearer secret-123":
            return httpx.Response(401, text="Invalid token")
        return httpx.Response(200, json={"user": "maadan-dev"})

    with _mock_client(handler) as client:
        assert fetch_with_bearer_auth(client, "https://api.example.com/me", "secret-123") == {"user": "maadan-dev"}

        with pytest.raises(APIError) as exc:
            fetch_with_bearer_auth(client, "https://api.example.com/me", "wrong-key")
        assert exc.value.status_code == 401

        with pytest.raises(ValueError):
            fetch_with_bearer_auth(client, "https://api.example.com/me", "   ")


# ---------------------------------------------------------------------------
# Drill 3: POST JSON body
# ---------------------------------------------------------------------------
def test_drill_3_create_resource_posts_json_and_handles_201():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "POST"
        assert request.headers.get("Authorization") == "Bearer tok-9"
        body = json.loads(request.content.decode("utf-8"))
        return httpx.Response(201, json={"id": "inv_001", "amount": body["amount"]})

    with _mock_client(handler) as client:
        created = create_resource(client, "https://api.example.com/invoices", {"amount": 25000}, api_key="tok-9")
        assert created == {"id": "inv_001", "amount": 25000}


# ---------------------------------------------------------------------------
# Drill 4: Status code branching (404 -> None, 429 -> RateLimitError, 500 -> APIError)
# ---------------------------------------------------------------------------
def test_drill_4_fetch_or_none_handles_404_429_and_500():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/missing"):
            return httpx.Response(404, text="Not found")
        if request.url.path.endswith("/limited"):
            return httpx.Response(429, headers={"Retry-After": "12"}, text="Too many requests")
        if request.url.path.endswith("/broken"):
            return httpx.Response(503, text="Service unavailable")
        return httpx.Response(200, json={"ok": True})

    with _mock_client(handler) as client:
        assert fetch_or_none(client, "https://api.example.com/ok") == {"ok": True}
        assert fetch_or_none(client, "https://api.example.com/missing") is None

        with pytest.raises(RateLimitError) as rl:
            fetch_or_none(client, "https://api.example.com/limited")
        assert rl.value.retry_after == pytest.approx(12.0)

        with pytest.raises(APIError) as err:
            fetch_or_none(client, "https://api.example.com/broken")
        assert err.value.status_code == 503


# ---------------------------------------------------------------------------
# Drill 5: Paginated GET loop + max_pages cap
# ---------------------------------------------------------------------------
def test_drill_5_fetch_all_pages_stops_cleanly_and_respects_cap():
    pages = {
        "1": {"items": [{"id": 1}, {"id": 2}], "has_more": True},
        "2": {"items": [{"id": 3}], "has_more": False},
    }

    def handler(request: httpx.Request) -> httpx.Response:
        p = request.url.params.get("page", "1")
        return httpx.Response(200, json=pages[p])

    with _mock_client(handler) as client:
        items = fetch_all_pages(client, "https://api.example.com/items", max_pages=5)
        assert [x["id"] for x in items] == [1, 2, 3]

    # Infinite has_more=True must still stop at max_pages
    calls = 0

    def endless_handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(200, json={"items": [{"id": calls}], "has_more": True})

    with _mock_client(endless_handler) as client:
        capped = fetch_all_pages(client, "https://api.example.com/items", max_pages=3)
        assert len(capped) == 3 and calls == 3


# ---------------------------------------------------------------------------
# Drill 6: Exponential backoff retry (transient only, never permanent 4xx)
# ---------------------------------------------------------------------------
def test_drill_6_retries_503_with_exponential_backoff_and_succeeds():
    attempts = 0
    sleeps: list[float] = []

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        if attempts < 3:
            return httpx.Response(503, text="Temporary outage")
        return httpx.Response(200, json={"recovered": True})

    with _mock_client(handler) as client:
        res = request_with_retry(
            client,
            "GET",
            "https://api.example.com/flaky",
            max_retries=3,
            base_delay=0.5,
            sleep_fn=sleeps.append,
        )
        assert res == {"recovered": True}
        assert attempts == 3
        assert sleeps == [0.5, 1.0]


def test_drill_6_does_not_retry_permanent_400_error():
    attempts = 0
    sleeps: list[float] = []

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        return httpx.Response(400, text="Bad request payload")

    with _mock_client(handler) as client:
        with pytest.raises(APIError) as exc:
            request_with_retry(
                client,
                "POST",
                "https://api.example.com/bad",
                json_body={"x": 1},
                max_retries=3,
                sleep_fn=sleeps.append,
            )
        assert exc.value.status_code == 400
        assert attempts == 1
        assert sleeps == []


# ---------------------------------------------------------------------------
# Drill 7: OpenAI / Groq Chat Completions (final + tool_call)
# ---------------------------------------------------------------------------
def test_drill_7_call_chat_completion_parses_tool_call_and_final():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers.get("Authorization") == "Bearer gsk_test"
        body = json.loads(request.content.decode("utf-8"))
        if body.get("tools"):
            return httpx.Response(
                200,
                json={
                    "choices": [
                        {
                            "message": {
                                "role": "assistant",
                                "content": None,
                                "tool_calls": [
                                    {
                                        "id": "call_1",
                                        "type": "function",
                                        "function": {
                                            "name": "calculator",
                                            "arguments": '{"expression": "85000 * 3"}',
                                        },
                                    }
                                ],
                            }
                        }
                    ]
                },
            )
        return httpx.Response(
            200,
            json={"choices": [{"message": {"role": "assistant", "content": "Hello from Groq!"}}]},
        )

    with _mock_client(handler) as client:
        tool_res = call_chat_completion(
            client,
            "https://api.groq.com/openai/v1/chat/completions",
            api_key="gsk_test",
            model="openai/gpt-oss-120b",
            messages=[{"role": "user", "content": "Multiply 85000 by 3"}],
            tools=[{"type": "function", "function": {"name": "calculator"}}],
        )
        assert tool_res == {
            "type": "tool_call",
            "tool_name": "calculator",
            "arguments": {"expression": "85000 * 3"},
        }

        final_res = call_chat_completion(
            client,
            "https://api.groq.com/openai/v1/chat/completions",
            api_key="gsk_test",
            model="openai/gpt-oss-120b",
            messages=[{"role": "user", "content": "Say hi"}],
        )
        assert final_res == {"type": "final", "content": "Hello from Groq!"}


# ---------------------------------------------------------------------------
# Drill 8: Streaming SSE response
# ---------------------------------------------------------------------------
def test_drill_8_read_sse_stream_concatenates_deltas():
    sse_body = (
        'data: {"choices": [{"delta": {"content": "Lagos "}}]}\n\n'
        'data: {"choices": [{"delta": {"content": "AI "}}]}\n\n'
        'data: {"choices": [{"delta": {}}]}\n\n'
        'data: {"choices": [{"delta": {"content": "Engineer"}}]}\n\n'
        "data: [DONE]\n\n"
    )

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            headers={"Content-Type": "text/event-stream"},
            content=sse_body.encode("utf-8"),
        )

    with _mock_client(handler) as client:
        text = read_sse_stream(client, "https://api.groq.com/openai/v1/chat/completions", {"stream": True})
        assert text == "Lagos AI Engineer"
