"""Lab 06 — Part 3: Production FastAPI Serving Endpoint (with Offline CI Stub Mode).

Rule: Starter stub only — NO solution code included.
"""

from __future__ import annotations

from typing import Callable

from schemas import TicketRequest, TicketRoutingResponse


def normalize_ticket_text(text: str) -> str:
    """Clean noisy whitespace so the router is invariant to spacing artifacts."""
    raise NotImplementedError("TODO(Lab 06): Implement normalize_ticket_text in api.py")


def create_app(
    predictor: Callable[[str], TicketRoutingResponse] | None = None,
):
    """Build and return a FastAPI app with:

    - ``GET /health`` -> ``{"status": "ok"}``
    - ``POST /route`` accepting ``TicketRequest`` and returning ``TicketRoutingResponse``
      after normalizing input text via ``normalize_ticket_text``.
    - Supports injecting a lightweight deterministic ``predictor`` for fast CPU CI tests!
    """
    raise NotImplementedError("TODO(Lab 06): Implement create_app in api.py")
