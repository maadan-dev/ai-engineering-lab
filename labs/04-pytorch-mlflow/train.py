"""Lab 04 — Part 3: Manual PyTorch Training Loop & Macro-F1 Metric.

Rule: Starter stub only — NO solution code included.
Write the manual PyTorch loop yourself (no Hugging Face `Trainer` or Lightning).
"""

from __future__ import annotations

from typing import Sequence


def macro_f1(y_true: Sequence[int], y_pred: Sequence[int], num_classes: int) -> float:
    """Compute unweighted Macro-F1 across ``0 .. num_classes - 1``.

    Requirements:
    - Raise ``ValueError`` if ``len(y_true) != len(y_pred)`` or ``len(y_true) == 0``.
    - For each class ``c`` in ``range(num_classes)``:
        precision = tp / (tp + fp)  (0.0 if denominator == 0)
        recall    = tp / (tp + fn)  (0.0 if denominator == 0)
        f1_c      = 2 * p * r / (p + r)  (0.0 if p + r == 0)
    - Return the arithmetic mean of ``f1_c`` across all ``num_classes`` classes.
    """
    raise NotImplementedError("TODO(Lab 04): Implement macro_f1 in train.py")


def train_one_epoch(
    model,
    dataloader,
    optimizer,
    criterion,
    device: str = "cpu",
    max_grad_norm: float = 1.0,
) -> float:
    """Run one manual training epoch and return mean training loss.

    Required PyTorch sequence inside the loop:
    1. ``model.train()``
    2. ``optimizer.zero_grad()``
    3. ``logits = model(input_ids, attention_mask)``
    4. ``loss = criterion(logits, labels)``
    5. ``loss.backward()``
    6. ``torch.nn.utils.clip_grad_norm_(model.parameters(), max_grad_norm)``
    7. ``optimizer.step()``
    """
    raise NotImplementedError("TODO(Lab 04): Implement train_one_epoch in train.py")


def evaluate_epoch(
    model,
    dataloader,
    criterion,
    num_classes: int,
    device: str = "cpu",
) -> dict[str, float]:
    """Evaluate model with ``model.eval()`` + ``torch.no_grad()``.

    Returns ``{"loss": float, "macro_f1": float, "accuracy": float}``.
    """
    raise NotImplementedError("TODO(Lab 04): Implement evaluate_epoch in train.py")
