"""Lab 02B — 8 Progressive HTTP & LLM API Drills (Starter Stubs Only, Zero Solutions).

Every drill accepts an `httpx.Client` (which can be a real client OR an offline
`httpx.MockTransport` client in pytest). Use real `httpx` calls (`client.get`,
`client.post`, `client.request`, `client.stream`) inside each function!
"""

from __future__ import annotations

import json
import time
from typing import Any, Callable

import httpx


class APIError(Exception):
    """Raised on unexpected HTTP API errors (includes status_code and detail)."""

    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(f"HTTP {status_code}: {message}")
        self.status_code = status_code
        self.message = message


class RateLimitError(APIError):
    """Raised on HTTP 429 Too Many Requests, preserving Retry-After seconds if sent."""

    def __init__(self, message: str = "Rate limited", retry_after: float | None = None) -> None:
        super().__init__(429, message)
        self.retry_after = retry_after


# ---------------------------------------------------------------------------
# DRILL 1 — Basic GET + Query Parameters
# ---------------------------------------------------------------------------
def fetch_json(
    client: httpx.Client,
    url: str,
    params: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Send an HTTP GET request with optional query `params` and return parsed JSON.

    Requirements:
    - Use `client.get(url, params=params)`.
    - Call `response.raise_for_status()` so HTTP 4xx/5xx raises `httpx.HTTPStatusError`.
    - Return `response.json()`.
    """
    raise NotImplementedError("TODO(Drill 1): Implement fetch_json in drills.py")


# ---------------------------------------------------------------------------
# DRILL 2 — Bearer Token Authentication Header
# ---------------------------------------------------------------------------
def fetch_with_bearer_auth(
    client: httpx.Client,
    url: str,
    api_key: str,
) -> dict[str, Any]:
    """Send an authenticated GET request with `Authorization: Bearer <api_key>`.

    Requirements:
    - Raise `ValueError` if `api_key.strip()` is empty.
    - Send headers `{"Authorization": f"Bearer {api_key}", "Accept": "application/json"}`.
    - If `response.status_code == 401`, raise `APIError(401, "Unauthorized")`.
    - Otherwise call `response.raise_for_status()` and return `response.json()`.
    """
    raise NotImplementedError("TODO(Drill 2): Implement fetch_with_bearer_auth in drills.py")


# ---------------------------------------------------------------------------
# DRILL 3 — POST JSON Payload
# ---------------------------------------------------------------------------
def create_resource(
    client: httpx.Client,
    url: str,
    payload: dict[str, Any],
    api_key: str | None = None,
) -> dict[str, Any]:
    """Send an HTTP POST request with a JSON body and return the created JSON object.

    Requirements:
    - Pass `json=payload` to `client.post(...)`.
    - Include `Authorization: Bearer <api_key>` header only if `api_key` is provided.
    - If `response.status_code` is not in `(200, 201)`, raise `APIError(response.status_code, response.text)`.
    - Return `response.json()`.
    """
    raise NotImplementedError("TODO(Drill 3): Implement create_resource in drills.py")


# ---------------------------------------------------------------------------
# DRILL 4 — Clean Status-Code Branching (404 vs 429 vs 5xx)
# ---------------------------------------------------------------------------
def fetch_or_none(client: httpx.Client, url: str) -> dict[str, Any] | None:
    """Fetch JSON from `url`, handling common production HTTP error codes cleanly.

    Requirements:
    - `200` -> return `response.json()`.
    - `404` -> return `None` (resource missing is NOT a crash!).
    - `429` -> parse optional `Retry-After` header as `float` (or `None` if missing)
      and raise `RateLimitError(response.text, retry_after=...)`.
    - Any other status >= 400 -> raise `APIError(response.status_code, response.text)`.
    """
    raise NotImplementedError("TODO(Drill 4): Implement fetch_or_none in drills.py")


# ---------------------------------------------------------------------------
# DRILL 5 — Paginated GET Loop (With Safety Cap)
# ---------------------------------------------------------------------------
def fetch_all_pages(
    client: httpx.Client,
    url: str,
    max_pages: int = 10,
) -> list[dict[str, Any]]:
    """Fetch paginated items from `url?page=1`, `url?page=2`, ... and combine them.

    Expected response JSON per page:
        {"items": [...], "has_more": true | false}

    Requirements:
    - Start at `page = 1` and loop up to `max_pages` (never infinite-loop!).
    - Call `client.get(url, params={"page": page})` and `response.raise_for_status()`.
    - Extend your result list with `data.get("items", [])`.
    - Stop early as soon as `not data.get("has_more")` or `items` is empty.
    """
    raise NotImplementedError("TODO(Drill 5): Implement fetch_all_pages in drills.py")


# ---------------------------------------------------------------------------
# DRILL 6 — Exponential Backoff Retry for Transient Errors Only
# ---------------------------------------------------------------------------
def request_with_retry(
    client: httpx.Client,
    method: str,
    url: str,
    *,
    json_body: dict[str, Any] | None = None,
    max_retries: int = 3,
    base_delay: float = 0.5,
    sleep_fn: Callable[[float], None] = time.sleep,
) -> dict[str, Any]:
    """Send an HTTP request, retrying ONLY transient failures (`429`, `5xx`, timeouts).

    Requirements:
    - Permanent client errors (`400`, `401`, `403`, `404`) must NOT be retried:
      raise `APIError(response.status_code, response.text)` immediately!
    - Retry on status in `{429, 500, 502, 503, 504}` or `httpx.TimeoutException`.
    - Before retry attempt `attempt` (0-indexed: 0, 1, 2...), call
      `sleep_fn(base_delay * (2 ** attempt))` (so tests can verify backoff without waiting!).
    - On success (`2xx`), return `response.json()`.
    - If all retries are exhausted, raise `APIError` (or re-raise `httpx.TimeoutException`).
    """
    raise NotImplementedError("TODO(Drill 6): Implement request_with_retry in drills.py")


# ---------------------------------------------------------------------------
# DRILL 7 — OpenAI / Groq Chat Completions + Tool Call Parsing
# ---------------------------------------------------------------------------
def call_chat_completion(
    client: httpx.Client,
    url: str,
    api_key: str,
    model: str,
    messages: list[dict[str, Any]],
    tools: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Call an OpenAI/Groq-compatible `/v1/chat/completions` endpoint.

    Requirements:
    - POST JSON with `"model"`, `"messages"`, and (if `tools` is provided) `"tools"` & `"tool_choice": "auto"`.
    - Send `Authorization: Bearer <api_key>`.
    - If `response.is_error`, raise `APIError(response.status_code, response.text)`.
    - Inspect `msg = response.json()["choices"][0]["message"]`:
      * If `msg.get("tool_calls")` is non-empty, parse the first tool call's
        `function["arguments"]` JSON string into a Python dict and return:
        `{"type": "tool_call", "tool_name": fn["name"], "arguments": parsed_args}`
      * Otherwise return:
        `{"type": "final", "content": msg.get("content", "")}`
    """
    raise NotImplementedError("TODO(Drill 7): Implement call_chat_completion in drills.py")


# ---------------------------------------------------------------------------
# DRILL 8 — Streaming Server-Sent Events (SSE) LLM Response
# ---------------------------------------------------------------------------
def read_sse_stream(
    client: httpx.Client,
    url: str,
    payload: dict[str, Any],
) -> str:
    """POST to a streaming SSE endpoint (`text/event-stream`) and join streamed text deltas.

    Each SSE line looks like:
        data: {"choices": [{"delta": {"content": "Hello"}}]}
        data: {"choices": [{"delta": {"content": " world"}}]}
        data: [DONE]

    Requirements:
    - Use `with client.stream("POST", url, json=payload) as response:`.
    - Call `response.raise_for_status()`.
    - Iterate `response.iter_lines()`, ignore blank lines or lines not starting with `"data:"`.
    - Strip `"data:"` prefix and whitespace; stop when chunk == `"[DONE]"`.
    - Parse JSON, extract `choices[0]["delta"].get("content", "")`, and return the joined string.
    """
    raise NotImplementedError("TODO(Drill 8): Implement read_sse_stream in drills.py")
