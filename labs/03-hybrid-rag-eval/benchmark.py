"""Lab 03 — End-to-End Hybrid RAG Benchmark Runner.

Wires your own `ingest.py`, `retriever.py`, and `evaluate.py` together with:
- Dense retrieval: `fastembed` (`BAAI/bge-small-en-v1.5`) + `faiss.IndexFlatIP`
- Lexical retrieval: `rank-bm25` (`BM25Okapi`) with code-preserving tokenizer
- Reranking: `fastembed.rerank.cross_encoder.TextCrossEncoder`
  (`Xenova/ms-marco-MiniLM-L-6-v2`)

Run from repo root:
    .\\.venv\\Scripts\\python.exe labs\\03-hybrid-rag-eval\\benchmark.py

Outputs console tables and writes `labs/03-hybrid-rag-eval/benchmark_report.md`.
"""

from __future__ import annotations

import json
import re
import time
from pathlib import Path
from typing import Callable

import faiss
import numpy as np
from fastembed import TextEmbedding
from fastembed.rerank.cross_encoder import TextCrossEncoder
from rank_bm25 import BM25Okapi

from evaluate import mrr_at_k, recall_at_k, summarize_eval_results
from ingest import Chunk, load_corpus_chunks
from retriever import HybridRetriever, RetrievalMode, RetrievedChunk

LAB_DIR = Path(__file__).resolve().parent
CORPUS_DIR = LAB_DIR / "corpus"
EVAL_SET_PATH = LAB_DIR / "dataset" / "eval_set.jsonl"
REPORT_PATH = LAB_DIR / "benchmark_report.md"

EMBED_MODEL = "BAAI/bge-small-en-v1.5"
RERANK_MODEL = "Xenova/ms-marco-MiniLM-L-6-v2"
MAX_WORDS = 120
OVERLAP_WORDS = 20
CANDIDATE_POOL = 20
K_RRF = 60
TOP_K = 5
MODES: tuple[RetrievalMode, ...] = ("dense", "bm25", "hybrid", "hybrid_rerank")


def tokenize_for_bm25(text: str) -> list[str]:
    """Lowercase tokenizer that keeps hyphenated codes like `ERR-4092` intact."""
    return re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", text.lower())


def matches_filter(chunk: Chunk, metadata_filter: dict | None) -> bool:
    """Return True if a chunk satisfies all key/value constraints in `metadata_filter`."""
    if not metadata_filter:
        return True
    return all(chunk.metadata.get(k) == v for k, v in metadata_filter.items())


def load_eval_set(path: Path) -> list[dict]:
    """Load labeled JSONL evaluation queries."""
    items: list[dict] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            items.append(json.loads(line))
    return items


def build_bm25_search_fn(
    chunks: list[Chunk],
) -> Callable[[str, int, dict | None], list[RetrievedChunk]]:
    """Build a BM25 search function matching HybridRetriever's expected signature."""
    tokenized_docs = [tokenize_for_bm25(f"{c.section} {c.text}") for c in chunks]
    bm25 = BM25Okapi(tokenized_docs)

    def search(query: str, top_k: int, metadata_filter: dict | None = None) -> list[RetrievedChunk]:
        tokens = tokenize_for_bm25(query)
        scores = bm25.get_scores(tokens)
        ranked_indices = np.argsort(scores)[::-1]
        hits: list[RetrievedChunk] = []
        for idx in ranked_indices:
            chunk = chunks[int(idx)]
            if not matches_filter(chunk, metadata_filter):
                continue
            hits.append(
                RetrievedChunk(
                    chunk_id=chunk.chunk_id,
                    score=float(scores[int(idx)]),
                    text=chunk.text,
                    metadata=chunk.metadata,
                )
            )
            if len(hits) >= top_k:
                break
        return hits

    return search


def build_dense_search_fn(
    chunks: list[Chunk],
    embedder: TextEmbedding,
) -> Callable[[str, int, dict | None], list[RetrievedChunk]]:
    """Build a FAISS inner-product search function over L2-normalized embeddings."""
    doc_texts = [f"{c.section}\n{c.text}" for c in chunks]
    doc_vectors = np.asarray(list(embedder.embed(doc_texts)), dtype=np.float32)
    faiss.normalize_L2(doc_vectors)

    dim = doc_vectors.shape[1]
    index = faiss.IndexFlatIP(dim)
    index.add(doc_vectors)

    def search(query: str, top_k: int, metadata_filter: dict | None = None) -> list[RetrievedChunk]:
        q_vec = np.asarray(list(embedder.query_embed(query)), dtype=np.float32)
        if q_vec.ndim == 1:
            q_vec = q_vec.reshape(1, -1)
        faiss.normalize_L2(q_vec)

        fetch_k = len(chunks) if metadata_filter else min(top_k, len(chunks))
        scores, indices = index.search(q_vec, fetch_k)
        hits: list[RetrievedChunk] = []
        for score, idx in zip(scores[0], indices[0]):
            if idx < 0:
                continue
            chunk = chunks[int(idx)]
            if not matches_filter(chunk, metadata_filter):
                continue
            hits.append(
                RetrievedChunk(
                    chunk_id=chunk.chunk_id,
                    score=float(score),
                    text=chunk.text,
                    metadata=chunk.metadata,
                )
            )
            if len(hits) >= top_k:
                break
        return hits

    return search


def build_rerank_fn(
    reranker: TextCrossEncoder,
) -> Callable[[str, list[RetrievedChunk], int], list[RetrievedChunk]]:
    """Wrap fastembed's TextCrossEncoder into HybridRetriever's `rerank_fn` signature."""

    def rerank(query: str, candidates: list[RetrievedChunk], top_k: int) -> list[RetrievedChunk]:
        if not candidates:
            return []
        doc_texts = [c.text for c in candidates]
        ce_scores = list(reranker.rerank(query, doc_texts))
        rescored = [
            RetrievedChunk(
                chunk_id=c.chunk_id,
                score=float(score),
                text=c.text,
                metadata=c.metadata,
            )
            for c, score in zip(candidates, ce_scores)
        ]
        rescored.sort(key=lambda c: c.score, reverse=True)
        return rescored[:top_k]

    return rerank


def evaluate_mode(
    retriever: HybridRetriever,
    eval_items: list[dict],
    mode: RetrievalMode,
    top_k: int,
) -> tuple[dict, list[dict]]:
    """Run one retrieval mode across the full eval set and return (summary, records)."""
    records: list[dict] = []
    for item in eval_items:
        query = item["query"]
        start = time.perf_counter()
        hits = retriever.retrieve(query, mode=mode, top_k=top_k)
        latency_ms = (time.perf_counter() - start) * 1000.0
        records.append(
            {
                "query": query,
                "category": item["category"],
                "expected_chunk_ids": item["expected_chunk_ids"],
                "retrieved_chunk_ids": [h.chunk_id for h in hits],
                "latency_ms": latency_ms,
            }
        )
    summary = summarize_eval_results(records, k=top_k)
    return summary, records


def format_markdown_report(
    num_docs: int,
    num_chunks: int,
    eval_items: list[dict],
    summaries: dict[RetrievalMode, dict],
    all_records: dict[RetrievalMode, list[dict]],
    notable_rows: list[str],
    index_seconds: float,
) -> str:
    cat_counts: dict[str, int] = {}
    for item in eval_items:
        cat_counts[item["category"]] = cat_counts.get(item["category"], 0) + 1

    lines = [
        "# Lab 03 Benchmark Report: Hybrid RAG Retrieval Evaluation",
        "",
        "## Setup",
        f"- **Corpus:** {num_docs} Markdown documents → **{num_chunks} chunks** (`max_words={MAX_WORDS}`, `overlap_words={OVERLAP_WORDS}` via `ingest.load_corpus_chunks`)",
        f"- **Evaluation set:** {len(eval_items)} queries (`exact_code={cat_counts.get('exact_code', 0)}`, `semantic={cat_counts.get('semantic', 0)}`, `multi_hop={cat_counts.get('multi_hop', 0)}`, `unanswerable={cat_counts.get('unanswerable', 0)}`)",
        f"- **Dense model:** `{EMBED_MODEL}` (`fastembed` ONNX + `faiss.IndexFlatIP`, L2-normalized)",
        "- **Lexical index:** `BM25Okapi` (`rank-bm25`, code-preserving regex tokenizer)",
        f"- **Cross-Encoder reranker:** `{RERANK_MODEL}` (`fastembed` ONNX)",
        f"- **Fusion params:** `k_rrf={K_RRF}`, `candidate_pool={CANDIDATE_POOL}`, `top_k={TOP_K}`",
        f"- **Cold index build time:** {index_seconds:.2f}s (includes model load/embed)",
        "",
        "## Overall Retrieval Metrics (k = 5)",
        "",
        "> Unanswerable queries (empty `expected_chunk_ids`) are excluded from Recall@5/MRR@5 averages and included only in latency measurements.",
        "",
        "| Mode | Queries Scored | Recall@5 | MRR@5 | p50 Latency (ms) | p95 Latency (ms) |",
        "| :--- | ---: | ---: | ---: | ---: | ---: |",
    ]
    for mode in MODES:
        ov = summaries[mode]["overall"]
        lines.append(
            f"| `{mode}` | {ov['count']} | {ov['recall_at_k']:.3f} | {ov['mrr_at_k']:.3f} | {ov['p50_ms']:.1f} | {ov['p95_ms']:.1f} |"
        )

    lines.extend(
        [
            "",
            "## Slice Breakdown by Query Category (Recall@5 / MRR@5)",
            "",
            "| Category | n | `dense` | `bm25` | `hybrid` | `hybrid_rerank` |",
            "| :--- | ---: | :---: | :---: | :---: | :---: |",
        ]
    )
    categories = sorted(summaries["dense"]["by_category"].keys())
    for cat in categories:
        n = summaries["dense"]["by_category"][cat]["count"]
        cells = []
        for mode in MODES:
            s = summaries[mode]["by_category"][cat]
            cells.append(f"{s['recall_at_k']:.3f} / {s['mrr_at_k']:.3f}")
        lines.append(f"| `{cat}` | {n} | " + " | ".join(cells) + " |")

    lines.extend(
        [
            "",
            "## Notable Per-Query Differences (Top-3 Retrieved IDs)",
            "",
        ]
    )
    if notable_rows:
        lines.extend(notable_rows)
    else:
        lines.append("- All four modes produced identical Recall@5 and MRR@5 on every scored query.")

    lines.extend(
        [
            "",
            "## Failure Analysis & Engineering Takeaways",
            "",
            "*(Fill these 3 points in your own words after reading the real numbers above.)*",
            "",
            "1. **Where did `hybrid` beat `dense` or `bm25`?** Look at the `exact_code`, `semantic`, and `multi_hop` slices above — explain one concrete query where RRF rescued a miss.",
            "2. **Was `hybrid_rerank` worth the latency?** Compare its MRR@5 gain against the p50/p95 millisecond jump on CPU.",
            "3. **One failure case or surprise:** Pick any query where a mode ranked the wrong chunk first (or missed it) and explain why.",
            "",
        ]
    )
    return "\n".join(lines)


def collect_notable_diffs(
    eval_items: list[dict],
    all_records: dict[RetrievalMode, list[dict]],
) -> list[str]:
    """Find queries where Recall@5 or MRR@5 differed across retrieval modes."""
    diffs: list[str] = []
    for i, item in enumerate(eval_items):
        expected = item["expected_chunk_ids"]
        if not expected:
            continue
        scores_by_mode: dict[RetrievalMode, tuple[float, float]] = {}
        for mode in MODES:
            rec = all_records[mode][i]
            scores_by_mode[mode] = (
                recall_at_k(rec["retrieved_chunk_ids"], expected, k=TOP_K),
                mrr_at_k(rec["retrieved_chunk_ids"], expected, k=TOP_K),
            )
        if len(set(scores_by_mode.values())) <= 1:
            continue
        parts = [f"- **[{item['category']}]** \"{item['query']}\" (expected: `{expected}`)"]
        for mode in MODES:
            r_val, m_val = scores_by_mode[mode]
            top3 = all_records[mode][i]["retrieved_chunk_ids"][:3]
            parts.append(f"  - `{mode}`: R@5={r_val:.2f}, MRR@5={m_val:.2f} → `{top3}`")
        diffs.append("\n".join(parts))
    return diffs


def main() -> None:
    print("1/4 Loading corpus using your ingest.load_corpus_chunks()...")
    chunks = load_corpus_chunks(CORPUS_DIR, max_words=MAX_WORDS, overlap_words=OVERLAP_WORDS)
    num_docs = len({c.doc_id for c in chunks})
    eval_items = load_eval_set(EVAL_SET_PATH)
    print(f"    Loaded {num_docs} docs -> {len(chunks)} chunks, {len(eval_items)} eval queries.")

    print(f"2/4 Initializing models & indexes (first run downloads ~90 MB ONNX models once)...")
    t0 = time.perf_counter()
    embedder = TextEmbedding(model_name=EMBED_MODEL)
    reranker = TextCrossEncoder(model_name=RERANK_MODEL)
    bm25_search_fn = build_bm25_search_fn(chunks)
    dense_search_fn = build_dense_search_fn(chunks, embedder)
    rerank_fn = build_rerank_fn(reranker)
    index_seconds = time.perf_counter() - t0
    print(f"    Indexes ready in {index_seconds:.2f}s.")

    retriever = HybridRetriever(
        dense_search_fn=dense_search_fn,
        bm25_search_fn=bm25_search_fn,
        rerank_fn=rerank_fn,
        k_rrf=K_RRF,
        candidate_pool=CANDIDATE_POOL,
    )

    print("3/4 Warming up models once (so cold-start overhead doesn't skew latency)...")
    retriever.retrieve("warm up query", mode="hybrid_rerank", top_k=TOP_K)

    print("4/4 Benchmarking all 4 modes at k=5...")
    summaries: dict[RetrievalMode, dict] = {}
    all_records: dict[RetrievalMode, list[dict]] = {}
    for mode in MODES:
        summary, records = evaluate_mode(retriever, eval_items, mode=mode, top_k=TOP_K)
        summaries[mode] = summary
        all_records[mode] = records
        ov = summary["overall"]
        print(
            f"    {mode:<14} | R@5={ov['recall_at_k']:.3f} | MRR@5={ov['mrr_at_k']:.3f} "
            f"| p50={ov['p50_ms']:6.1f}ms | p95={ov['p95_ms']:6.1f}ms"
        )

    notable_rows = collect_notable_diffs(eval_items, all_records)
    report = format_markdown_report(
        num_docs=num_docs,
        num_chunks=len(chunks),
        eval_items=eval_items,
        summaries=summaries,
        all_records=all_records,
        notable_rows=notable_rows,
        index_seconds=index_seconds,
    )
    REPORT_PATH.write_text(report, encoding="utf-8")
    print(f"\nSaved report -> {REPORT_PATH}")
    print(f"Notable per-query differences found: {len(notable_rows)}")


if __name__ == "__main__":
    main()
