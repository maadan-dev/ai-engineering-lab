"""Lab 04 — Part 1: Reproducible Stratified Data Pipeline & Vocabulary Builder.

Rule: Starter stub only — NO solution code included.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass


@dataclass
class SplitData:
    train_indices: list[int]
    val_indices: list[int]
    test_indices: list[int]


def stratified_split(
    labels: Sequence[int],
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
    seed: int = 42,
) -> SplitData:
    """Split sample indices into disjoint stratified train / val / test partitions.

    Requirements:
    - ``train_ratio + val_ratio < 1.0`` (the remainder goes to ``test``); raise
      ``ValueError`` otherwise or if any ratio <= 0.
    - Every sample index ``0 .. len(labels) - 1`` must appear in **exactly one**
      of ``train_indices``, ``val_indices``, ``test_indices`` (zero leakage!).
    - Deterministic given ``seed`` (use ``random.Random(seed)`` or NumPy Generator).
    - Preserve per-class proportions across splits (each class represented in
      train/val/test whenever class count >= 3).
    """
    raise NotImplementedError("TODO(Lab 04): Implement stratified_split in data.py")


def build_vocab(
    train_texts: Sequence[str],
    min_freq: int = 1,
    max_size: int | None = None,
) -> dict[str, int]:
    """Fit a whitespace/lowercase token vocabulary strictly on ``train_texts``.

    Requirements:
    - Reserve ``"<pad>": 0`` and ``"<unk>": 1``.
    - Never inspect validation or test texts here (zero leakage!).
    - Include tokens whose frequency in ``train_texts`` is ``>= min_freq``,
      respecting ``max_size`` (if provided, keeping most frequent tokens first).
    """
    raise NotImplementedError("TODO(Lab 04): Implement build_vocab in data.py")


def pad_collate(batch: Sequence[tuple[list[int], int]], pad_id: int = 0):
    """Collate variable-length ``(token_ids, label)`` pairs into padded PyTorch tensors.

    Returns ``(input_ids, attention_mask, labels)``:
    - ``input_ids``: ``torch.LongTensor`` of shape ``(B, max_len)`` padded with ``pad_id``
    - ``attention_mask``: ``torch.LongTensor`` of shape ``(B, max_len)`` (1 for real tokens, 0 for pad)
    - ``labels``: ``torch.LongTensor`` of shape ``(B,)``
    """
    raise NotImplementedError("TODO(Lab 04): Implement pad_collate in data.py")
