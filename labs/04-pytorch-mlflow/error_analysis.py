"""Lab 04 — Part 4: High-Confidence Error Analysis.

Rule: Starter stub only — NO solution code included.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Sequence


@dataclass
class ConfidentError:
    index: int
    true_label: int
    pred_label: int
    confidence: float
    text: str


def top_confident_errors(
    texts: Sequence[str],
    y_true: Sequence[int],
    y_pred: Sequence[int],
    confidences: Sequence[float],
    top_n: int = 10,
) -> list[ConfidentError]:
    """Return the ``top_n`` misclassified examples sorted by descending confidence.

    Requirements:
    - Include ONLY rows where ``y_pred[i] != y_true[i]``.
    - Sort by ``confidence`` descending (tie-break by ascending ``index``).
    - Return at most ``top_n`` ``ConfidentError`` objects.
    """
    raise NotImplementedError("TODO(Lab 04): Implement top_confident_errors in error_analysis.py")
