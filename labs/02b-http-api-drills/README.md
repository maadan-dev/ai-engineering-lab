# Lab 02B: HTTP & LLM API Drills (`02b-http-api-drills`)

> **Rule:** Starter stubs + offline `pytest` suite only — **zero solutions included**. Complete these 8 progressive drills so calling *any* REST or LLM HTTP API (`Groq`, `OpenAI`, `GitHub`, `Shopify`, `Paystack`, `Hugging Face`) becomes automatic muscle memory.

## The 4-Part HTTP Pattern (Every API on Earth)
```python
resp = client.post(url, headers={"Authorization": f"Bearer {token}"}, json=payload, timeout=15.0)
resp.raise_for_status()   # catch 4xx / 5xx loudly
data = resp.json()        # unpack into a normal Python dict
```

## Drill Ladder (Easy → Production)

| # | Function (`drills.py`) | What You Practice |
|---|---|---|
| **1** | `fetch_json` | `GET` request + query `params` + `raise_for_status()` + `.json()` |
| **2** | `fetch_with_bearer_auth` | `Authorization: Bearer <token>` header + `401` handling |
| **3** | `create_resource` | `POST` with `json=` body + checking `200`/`201` + returning created dict |
| **4** | `fetch_or_none` | Status-code branching: `404 → None`, `429 → RateLimitError(retry_after)`, `5xx → APIError` |
| **5** | `fetch_all_pages` | Pagination loop (`?page=1, 2, ...`) with `max_pages` safety cap |
| **6** | `request_with_retry` | Retry transient `429`/`5xx`/timeouts with exponential backoff (never retry `400`/`401`/`404`!) |
| **7** | `call_chat_completion` | OpenAI/Groq `/v1/chat/completions` POST + parsing `final` vs. `tool_calls` |
| **8** | `read_sse_stream` | Streaming Server-Sent Events (`data: {...}` until `data: [DONE]`) like live LLM chat |

## How to Run Tests (100% Offline, Instant!)
Tests inject `httpx.MockTransport`, so you write **real `httpx` client calls** while testing `200`, `401`, `404`, `429`, `503`, timeouts, pagination, and SSE streams offline with zero API keys!

Run all drills:
```powershell
.\.venv\Scripts\pytest labs/02b-http-api-drills -v
```

Run one drill at a time:
```powershell
.\.venv\Scripts\pytest labs/02b-http-api-drills -k drill_1 -v
```
