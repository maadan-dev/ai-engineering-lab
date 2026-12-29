"""Lab 03 — Part 2: Reciprocal Rank Fusion (RRF) & Unified Hybrid Retriever.

Rule: Starter stub only — NO solution code included.
Implement RRF yourself in pure Python (no opaque wrapper libraries).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable, Literal, Sequence


RetrievalMode = Literal["dense", "bm25", "hybrid", "hybrid_rerank"]


@dataclass
class RetrievedChunk:
    chunk_id: str
    score: float
    text: str = ""
    metadata: dict | None = None


def reciprocal_rank_fusion(
    ranked_lists: Sequence[Sequence[str]],
    k_rrf: int = 60,
    top_k: int | None = None,
) -> list[tuple[str, float]]:
    """Fuse multiple ranked lists of chunk IDs using Reciprocal Rank Fusion.

    Formula (1-based rank ``r`` within each list):
        RRF(d) = sum_{L in ranked_lists} 1.0 / (k_rrf + rank_L(d))

    Requirements:
    - Raise ``ValueError`` if ``k_rrf <= 0``.
    - If the same ``chunk_id`` appears more than once in the *same* ranked list,
      keep only its best (earliest / smallest 1-based) rank in that list.
    - Sort results by descending RRF score; break exact score ties deterministically
      by ascending ``chunk_id`` (lexicographical order).
    - If ``top_k`` is provided, return at most ``top_k`` ``(chunk_id, score)`` tuples.
    """
    if k_rrf <= 0:
        raise ValueError(f"k_rrf must be positive, got {k_rrf}")

    scores: dict[str, float] = {}

    for ranked in ranked_lists:
        seen: set[str] = set()
        for rank, chunk_id in enumerate(ranked, start=1):
            if chunk_id in seen:
                continue
            seen.add(chunk_id)
            scores[chunk_id] = scores.get(chunk_id, 0.0) + 1.0 / (k_rrf + rank)

    fused = sorted(scores.items(), key=lambda item: (-item[1], item[0]))
    return fused[:top_k]

class HybridRetriever:
    """Unified interface supporting ``dense``, ``bm25``, ``hybrid``, and ``hybrid_rerank``.

    Inject any dense search function, BM25 search function, and optional cross-encoder
    reranker so this class can be tested offline with tiny deterministic functions AND
    run live with Qdrant/FAISS + BM25 + CrossEncoder.
    """

    def __init__(
        self,
        dense_search_fn: Callable[[str, int, dict | None], list[RetrievedChunk]],
        bm25_search_fn: Callable[[str, int, dict | None], list[RetrievedChunk]],
        rerank_fn: Callable[[str, list[RetrievedChunk], int], list[RetrievedChunk]] | None = None,
        k_rrf: int = 60,
        candidate_pool: int = 20,
    ) -> None:
        self.dense_search_fn = dense_search_fn
        self.bm25_search_fn = bm25_search_fn
        self.rerank_fn = rerank_fn
        self.k_rrf = k_rrf
        self.candidate_pool = candidate_pool

    def retrieve(
        self,
        query: str,
        mode: RetrievalMode = "hybrid",
        top_k: int = 5,
        metadata_filter: dict | None = None,
    ) -> list[RetrievedChunk]:
        """Run retrieval in the requested mode and return up to ``top_k`` chunks.

        - ``dense``: return top_k from ``dense_search_fn``.
        - ``bm25``: return top_k from ``bm25_search_fn``.
        - ``hybrid``: fetch ``candidate_pool`` from dense + bm25, fuse via
          ``reciprocal_rank_fusion(..., k_rrf=self.k_rrf, top_k=top_k)``.
        - ``hybrid_rerank``: fuse ``candidate_pool`` candidates via RRF, then re-score
          with ``self.rerank_fn`` (raise ``ValueError`` if ``rerank_fn`` is None).
        """
        if mode == "dense":
            return self.dense_search_fn(query, top_k, metadata_filter)
        if mode == "bm25":
            return self.bm25_search_fn(query, top_k, metadata_filter)
        if not (mode == "hybrid" or mode == "hybrid_rerank"):
            raise ValueError("Invalid mode")
        if mode =="hybrid_rerank" and self.rerank_fn is None:
            raise ValueError("rerank_fn is None")
        
        dense_hits = self.dense_search_fn(query, self.candidate_pool, metadata_filter)
        bm25_hits = self.bm25_search_fn(query, self.candidate_pool, metadata_filter)

        by_id = {hit.chunk_id: hit for hit in dense_hits + bm25_hits}

        dense_ids = [hit.chunk_id for hit in dense_hits]
        bm25_ids = [hit.chunk_id for hit in bm25_hits]

        fusion_top_k = top_k if mode =="hybrid" else self.candidate_pool

        fused = reciprocal_rank_fusion([dense_ids, bm25_ids], k_rrf=self.k_rrf, top_k=fusion_top_k)

        fused_chunks = []
        for cid, rrf_score in fused:
            fused_chunks.append(RetrievedChunk(
                chunk_id=cid,
                score=rrf_score,
                text=by_id[cid].text,
                metadata=by_id[cid].metadata
            ))

        if mode == "hybrid_rerank":
            return self.rerank_fn(query, fused_chunks, top_k)
        return fused_chunks
        