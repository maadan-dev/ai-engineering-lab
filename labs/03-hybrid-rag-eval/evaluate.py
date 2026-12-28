"""Lab 03 — Part 3: Quantitative Retrieval Evaluation Harness.

Rule: Starter stub only — NO solution code included.
"""

from __future__ import annotations

from typing import Sequence


def recall_at_k(retrieved_ids: Sequence[str], expected_ids: Sequence[str], k: int = 5) -> float:
    """Compute Recall@k = |retrieved[:k] ∩ expected| / |expected|.

    Requirements:
    - Raise ``ValueError`` if ``k <= 0``.
    - If ``expected_ids`` is empty, return ``0.0`` (do not divide by zero).
    - Deduplicate ``retrieved_ids[:k]`` and ``expected_ids`` when counting hits.
    - Return a float in ``[0.0, 1.0]``.
    """
    if k <= 0:
        raise ValueError("k should be positive")
    if not expected_ids:
        return 0.0
    retrieved_set = set(retrieved_ids[:k])
    expected_set = set(expected_ids)
    common = retrieved_set & expected_set
    return len(common) / len(expected_set)


def mrr_at_k(retrieved_ids: Sequence[str], expected_ids: Sequence[str], k: int = 5) -> float:
    """Compute Reciprocal Rank@k: ``1 / rank`` of the *first* relevant hit in ``retrieved_ids[:k]``.

    Requirements:
    - Raise ``ValueError`` if ``k <= 0``.
    - ``rank`` is 1-based (rank 1 -> 1.0, rank 2 -> 0.5, rank 3 -> 1/3, ...).
    - Return ``0.0`` if no expected ID appears in ``retrieved_ids[:k]``.
    """
    if k <= 0:
        raise ValueError("k should be positive")
    expected_set = set(expected_ids)
    for rank, r in enumerate(retrieved_ids[:k], start=1):
        if r in expected_set:
            return 1.0 / rank
    return 0.0
        

def summarize_eval_results(
    records: Sequence[dict],
    k: int = 5,
) -> dict:
    """Aggregate overall and per-category Recall@k and MRR@k from evaluated queries.

    Each item in ``records`` has:
        {
            "query": str,
            "category": str,               # e.g., "semantic", "exact_code", "multi_hop"
            "expected_chunk_ids": list[str],
            "retrieved_chunk_ids": list[str],
            "latency_ms": float,
        }

    Note: Skip queries with empty ``expected_chunk_ids`` (e.g., ``unanswerable``)
    from retrieval Recall/MRR averages, or track them separately.

    Returns a dict containing at least:
        {
            "overall": {"recall_at_k": float, "mrr_at_k": float, "count": int, "p50_ms": float, "p95_ms": float},
            "by_category": {
                "<category>": {"recall_at_k": float, "mrr_at_k": float, "count": int},
                ...
            },
        }
    """
    raise NotImplementedError("TODO(Lab 03): Implement summarize_eval_results in evaluate.py")