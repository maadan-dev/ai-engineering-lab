"""Offline test suite for Lab 03: Hybrid RAG, Chunking, RRF & Evaluation Metrics.

Run from the repo root:
    pytest labs/03-hybrid-rag-eval

All tests run 100% offline with zero API keys or model downloads.
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

import pytest

LAB_DIR = Path(__file__).resolve().parent.parent
if str(LAB_DIR) not in sys.path:
    sys.path.insert(0, str(LAB_DIR))

from evaluate import mrr_at_k, recall_at_k, summarize_eval_results
from ingest import chunk_markdown_document, split_with_overlap
from retriever import HybridRetriever, RetrievedChunk, reciprocal_rank_fusion


# ---------------------------------------------------------------------------
# 1. Section-first chunking & overlap fallback
# ---------------------------------------------------------------------------
def test_split_with_overlap_respects_max_words_and_overlap():
    words = [f"w{i}" for i in range(25)]
    chunks = split_with_overlap(" ".join(words), max_words=10, overlap_words=3)
    assert len(chunks) >= 3
    for ch in chunks:
        assert len(ch.split()) <= 10
    # Consecutive chunks must share the last 3 words of the previous chunk
    first_tail = chunks[0].split()[-3:]
    second_head = chunks[1].split()[:3]
    assert first_tail == second_head
    # Final word must never be dropped
    assert "w24" in chunks[-1].split()


def test_split_with_overlap_rejects_invalid_params():
    with pytest.raises(ValueError):
        split_with_overlap("hello world", max_words=5, overlap_words=5)
    with pytest.raises(ValueError):
        split_with_overlap("hello world", max_words=0, overlap_words=0)
    with pytest.raises(ValueError):
        split_with_overlap("hello world", max_words=5, overlap_words=-1)


def test_chunk_markdown_document_preserves_sections_and_subchunks_long_body():
    long_body = " ".join(f"token{i}" for i in range(45))
    md = (
        "# Overview\n"
        "Short intro paragraph with code FIN-03.\n\n"
        "## Long Policy Section\n"
        f"{long_body}\n"
    )
    chunks = chunk_markdown_document(
        doc_id="policy_v1",
        markdown_text=md,
        category="finance",
        max_words=20,
        overlap_words=5,
    )
    assert len(chunks) >= 4
    assert chunks[0].section == "Overview"
    assert chunks[0].doc_id == "policy_v1"
    assert chunks[0].category == "finance"
    assert all(ch.section == "Long Policy Section" for ch in chunks[1:])
    assert all(len(ch.text.split()) <= 20 for ch in chunks)
    # Chunk IDs must be unique and chunk_index sequential
    assert len({ch.chunk_id for ch in chunks}) == len(chunks)
    assert [ch.chunk_index for ch in chunks] == list(range(len(chunks)))


# ---------------------------------------------------------------------------
# 2. Reciprocal Rank Fusion (RRF) & HybridRetriever
# ---------------------------------------------------------------------------
def test_rrf_exact_math_and_agreement_boost():
    dense = ["doc_a", "doc_b", "doc_c"]
    bm25 = ["doc_b", "doc_d", "doc_a"]
    fused = reciprocal_rank_fusion([dense, bm25], k_rrf=60)
    scores = dict(fused)

    # doc_b: rank 2 in dense + rank 1 in bm25 -> 1/62 + 1/61
    # doc_a: rank 1 in dense + rank 3 in bm25 -> 1/61 + 1/63
    expected_b = 1.0 / 62 + 1.0 / 61
    expected_a = 1.0 / 61 + 1.0 / 63
    assert math.isclose(scores["doc_b"], expected_b, rel_tol=1e-9)
    assert math.isclose(scores["doc_a"], expected_a, rel_tol=1e-9)
    assert fused[0][0] == "doc_b"
    assert fused[1][0] == "doc_a"


def test_rrf_deterministic_tie_breaking_and_dedup_within_list():
    # Both doc_z and doc_a get rank 1 in one list each -> identical RRF score 1/61
    fused = reciprocal_rank_fusion([["doc_z", "doc_z"], ["doc_a"]], k_rrf=60)
    assert [cid for cid, _ in fused] == ["doc_a", "doc_z"]
    assert math.isclose(fused[0][1], 1.0 / 61, rel_tol=1e-9)
    assert math.isclose(fused[1][1], 1.0 / 61, rel_tol=1e-9)


def test_hybrid_retriever_modes_work_and_rerank_is_invoked():
    dense_hits = [
        RetrievedChunk("c1", 0.9, "general overview"),
        RetrievedChunk("c2", 0.8, "policy text"),
    ]
    bm25_hits = [
        RetrievedChunk("c3", 12.0, "exact code ERR-4092"),
        RetrievedChunk("c2", 8.0, "policy text"),
    ]

    def fake_rerank(query: str, chunks: list[RetrievedChunk], top_k: int) -> list[RetrievedChunk]:
        # Pretend cross-encoder prefers exact code ERR-4092
        ordered = sorted(chunks, key=lambda c: ("ERR-4092" in c.text, c.score), reverse=True)
        return ordered[:top_k]

    retriever = HybridRetriever(
        dense_search_fn=lambda q, k, f: dense_hits[:k],
        bm25_search_fn=lambda q, k, f: bm25_hits[:k],
        rerank_fn=fake_rerank,
        k_rrf=60,
        candidate_pool=10,
    )

    hybrid_res = retriever.retrieve("ERR-4092", mode="hybrid", top_k=2)
    assert hybrid_res[0].chunk_id == "c2"  # appeared in both dense & bm25

    reranked = retriever.retrieve("ERR-4092", mode="hybrid_rerank", top_k=2)
    assert reranked[0].chunk_id == "c3"  # promoted by cross-encoder


# ---------------------------------------------------------------------------
# 3. Recall@k, MRR@k & Slice Breakdown
# ---------------------------------------------------------------------------
def test_recall_and_mrr_at_k_exact_values():
    retrieved = ["x1", "target_2", "x2", "target_1", "x3"]
    expected = ["target_1", "target_2"]
    assert math.isclose(recall_at_k(retrieved, expected, k=3), 0.5)
    assert math.isclose(recall_at_k(retrieved, expected, k=5), 1.0)
    assert math.isclose(mrr_at_k(retrieved, expected, k=5), 0.5)  # first hit at rank 2
    assert mrr_at_k(["a", "b", "c"], expected, k=3) == 0.0
    assert recall_at_k(["a", "b"], [], k=5) == 0.0


def test_summarize_eval_results_splits_by_category():
    records = [
        {
            "query": "What is FIN-03?",
            "category": "exact_code",
            "expected_chunk_ids": ["c_fin"],
            "retrieved_chunk_ids": ["c_fin", "c_other"],
            "latency_ms": 10.0,
        },
        {
            "query": "How do I get my food paid back?",
            "category": "semantic",
            "expected_chunk_ids": ["c_meal"],
            "retrieved_chunk_ids": ["c_other", "c_meal"],
            "latency_ms": 20.0,
        },
        {
            "query": "What is the CEO's dog's name?",
            "category": "unanswerable",
            "expected_chunk_ids": [],
            "retrieved_chunk_ids": ["c_other"],
            "latency_ms": 15.0,
        },
    ]
    summary = summarize_eval_results(records, k=5)
    assert summary["overall"]["count"] == 2
    assert math.isclose(summary["overall"]["recall_at_k"], 1.0)
    assert math.isclose(summary["overall"]["mrr_at_k"], 0.75)  # (1.0 + 0.5) / 2
    assert math.isclose(summary["by_category"]["exact_code"]["mrr_at_k"], 1.0)
    assert math.isclose(summary["by_category"]["semantic"]["mrr_at_k"], 0.5)
