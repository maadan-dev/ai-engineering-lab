"""Offline API contract & ML behavioral tests (Minimum Functionality + Invariance) for Lab 06.

Run from the repo root:
    pytest labs/06-lora-finetune/tests/test_api_and_behavior.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

LAB_DIR = Path(__file__).resolve().parent.parent
if str(LAB_DIR) not in sys.path:
    sys.path.insert(0, str(LAB_DIR))

from api import create_app, normalize_ticket_text
from schemas import TicketRoutingResponse


def _stub_router(clean_text: str) -> TicketRoutingResponse:
    """Tiny deterministic router for fast offline CI contract & behavioral tests."""
    lower = clean_text.lower()
    if "charged" in lower or "invoice" in lower:
        return TicketRoutingResponse(
            department="billing",
            priority="high",
            requires_escalation=True,
            summary="Billing or charge dispute",
        )
    if "hacked" in lower or "unauthorized" in lower:
        return TicketRoutingResponse(
            department="security",
            priority="high",
            requires_escalation=True,
            summary="Security incident reported",
        )
    return TicketRoutingResponse(
        department="general",
        priority="low",
        requires_escalation=False,
        summary="General customer inquiry",
    )


def test_normalize_ticket_text_collapses_whitespace():
    assert normalize_ticket_text("  Charged   twice\n\ton  invoice  ") == "Charged twice on invoice"


def test_api_health_and_minimum_functionality():
    pytest.importorskip("fastapi")
    from fastapi.testclient import TestClient

    client = TestClient(create_app(predictor=_stub_router))
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    resp = client.post("/route", json={"text": "I was charged twice on my invoice!"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["department"] == "billing"
    assert data["priority"] == "high"
    assert data["requires_escalation"] is True


def test_api_rejects_too_short_input_with_422():
    pytest.importorskip("fastapi")
    from fastapi.testclient import TestClient

    client = TestClient(create_app(predictor=_stub_router))
    resp = client.post("/route", json={"text": "hi"})
    assert resp.status_code == 422


def test_behavioral_invariance_whitespace_and_casing():
    """Invariance test: noisy whitespace/casing must produce identical routing decisions."""
    pytest.importorskip("fastapi")
    from fastapi.testclient import TestClient

    client = TestClient(create_app(predictor=_stub_router))
    r1 = client.post("/route", json={"text": "Unauthorized login on my account, I was hacked"})
    r2 = client.post("/route", json={"text": "   UNAUTHORIZED   login\n\ton my account, I was HACKED   "})
    assert r1.status_code == 200 and r2.status_code == 200
    assert r1.json() == r2.json()
