# API Rate Limits and Throttling

## Standard Request Quotas and 429 Responses
Public REST endpoints enforce sliding-window throttling to preserve platform stability. Starter workspaces receive 60 requests per minute, while Pro workspaces receive 600 requests per minute. Clients exceeding their quota receive HTTP `429 Too Many Requests` along with `Retry-After` (seconds) and `X-RateLimit-Remaining` headers. Integrations should implement exponential backoff with full jitter rather than tight retry loops.

## Burst Handling and Idempotency
Short traffic spikes up to 2x the sustained per-minute allowance are tolerated for 10 seconds if the client supplies a valid `Idempotency-Key` header on mutating POST requests. Duplicate keys seen within 24 hours replay the original response payload without double-charging usage credits.

## Enterprise Override Code LIM-204
Strategic customers running scheduled bulk migrations may request a temporary throughput lift using override code `LIM-204`. Approved `LIM-204` tickets raise the sustained ceiling to 5,000 requests per minute for up to 72 hours, logged with an automatic expiration rollback hook.
