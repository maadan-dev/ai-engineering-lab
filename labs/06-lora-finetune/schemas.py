"""Lab 06 — Part 1: Strict Structured-Output Contracts & LoRA Parameter Math.

Rule: Starter stub only — NO solution code included.
You may adapt the Pydantic schema below if you choose a different structured-output
domain (e.g., resume skill extractor), then update the matching tests accordingly.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


Department = Literal["billing", "technical", "account", "security", "general"]
Priority = Literal["low", "medium", "high"]


class TicketRequest(BaseModel):
    """API request payload for support ticket routing."""

    text: str = Field(..., min_length=5, max_length=4000, description="Raw customer support message.")


class TicketRoutingResponse(BaseModel):
    """Strict structured-output target for base-model vs. LoRA evaluation."""

    department: Department
    priority: Priority
    requires_escalation: bool
    summary: str = Field(..., min_length=3, max_length=240)


def lora_trainable_param_count(
    in_features: int,
    out_features: int,
    rank: int,
    num_adapted_matrices: int = 1,
) -> int:
    """Return total trainable LoRA parameters for low-rank update ΔW = B @ A.

    For a weight matrix W of shape (out_features, in_features):
        A has shape (rank, in_features)
        B has shape (out_features, rank)
    Multiply by ``num_adapted_matrices`` (e.g., 4 projections × N layers).

    Raise ``ValueError`` if any argument is ``<= 0``.
    """
    raise NotImplementedError("TODO(Lab 06): Implement lora_trainable_param_count in schemas.py")


def parse_and_validate_json(raw_output: str) -> TicketRoutingResponse | None:
    """Parse raw LLM text into a validated ``TicketRoutingResponse`` or return ``None``.

    Requirements:
    - Handle optional Markdown ```json ... ``` fences cleanly if present.
    - Return ``None`` (never crash evaluation!) if JSON is malformed or fails Pydantic validation.
    """
    raise NotImplementedError("TODO(Lab 06): Implement parse_and_validate_json in schemas.py")
