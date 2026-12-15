"""Lab 06 — Part 2: Dataset Integrity Checks & Base vs. LoRA Evaluation Harness.

Rule: Starter stub only — NO solution code included.
"""

from __future__ import annotations

from typing import Sequence

from schemas import TicketRoutingResponse, parse_and_validate_json


def find_train_eval_leakage(
    train_texts: Sequence[str],
    eval_texts: Sequence[str],
) -> set[str]:
    """Return normalized texts that appear in BOTH ``train_texts`` and ``eval_texts``.

    Normalization rule:
    - Strip leading/trailing whitespace, collapse internal whitespace runs to a
      single space, and lowercase.
    - A clean split MUST return an empty set ``set()``.
    """
    raise NotImplementedError("TODO(Lab 06): Implement find_train_eval_leakage in eval_benchmark.py")


def compute_benchmark_metrics(
    raw_outputs: Sequence[str],
    gold_labels: Sequence[TicketRoutingResponse],
) -> dict[str, float]:
    """Grade raw LLM outputs against gold structured labels.

    Requirements:
    - Raise ``ValueError`` if ``len(raw_outputs) != len(gold_labels)`` or empty.
    - Parse each output with ``parse_and_validate_json``.
    - Invalid/unparseable JSON counts as 0 for valid_schema_rate AND 0 for field accuracies.
    - Return a dict with at least:
        {
            "valid_schema_rate": float,     # in [0.0, 1.0]
            "department_accuracy": float,   # in [0.0, 1.0]
            "priority_accuracy": float,     # in [0.0, 1.0]
            "exact_match_rate": float,      # department + priority + requires_escalation all match
        }
    """
    raise NotImplementedError("TODO(Lab 06): Implement compute_benchmark_metrics in eval_benchmark.py")
