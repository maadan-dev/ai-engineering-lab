# Lab 03: Hybrid RAG, Vector DB & Evaluation Harness (`03-hybrid-rag-eval`)

> **Rule:** This file is a **build specification only** — no solution code is included. This lab directly levels up your `company-policy-rag` architecture into a production-grade retrieval & evaluation system.

## Goal
Build a benchmarked **Hybrid Retrieval + Reranking RAG pipeline** backed by a persistent vector store, and prove with **hard quantitative metrics** (Recall@k, MRR@k, Faithfulness, and Latency) whether Hybrid Search (BM25 + Dense via Reciprocal Rank Fusion) and Cross-Encoder Reranking actually beat Dense-only retrieval on a challenging test set.

## Prerequisites (Complete in Tracker First)
- `M3.1` DeepLearning.AI: Vector Databases — From Embeddings to Applications
- `M3.2` HF LLM Course Ch. 5: Semantic Search with FAISS
- `M3.3` HF Agents Course Unit 3: Agentic RAG
- `M3.4` HF Agents Course Bonus Unit 2: Agent Observability & Evaluation (+ DeepLearning.AI Evaluating & Debugging GenAI)

---

## What You Must Build

### 1. Corpus & Challenging Evaluation Dataset (`dataset/`)
- Assemble a corpus of **15–30 Markdown/text documents** (technical docs, synthetic company policies, or FAQ docs) containing:
  - Semantic phrasing mismatches (synonyms)
  - **Exact codes, IDs, SKUs, or rare terms** (e.g., `ERR-4092`, `FIN-03`, `Tier-2B`) where pure dense embeddings often struggle
  - Multi-section documents where some sections exceed 512 tokens (requiring section-aware sub-chunking with overlap!)
- Create an evaluation file `eval_set.jsonl` with **at least 25 labeled queries**:
  - `query`: string
  - `expected_chunk_ids`: list of ground-truth relevant chunk IDs
  - `category`: `"semantic"` | `"exact_code"` | `"multi_hop"` | `"unanswerable"`

### 2. Chunking & Persistent Indexing (`ingest.py`)
- Implement section-first chunking with a **token/word-length fallback splitter with overlap** so no chunk ever silently overflows the embedding model's context limit.
- Attach rich metadata to every chunk (`doc_id`, `section`, `category`, `chunk_index`).
- Build TWO indexes persisted to disk:
  1. **Dense Vector Store:** Qdrant (local disk mode), Chroma, or FAISS + metadata JSON — must support **metadata filtering** (e.g., filter by `category` or `doc_id`).
  2. **Sparse Lexical Index:** BM25 (e.g., `rank-bm25`).

### 3. Three Retrieval Modes (`retriever.py`)
Implement a unified interface supporting all 3 modes cleanly:
1. **`dense`** — Top-$k$ from your vector store.
2. **`hybrid`** — Retrieve top-20 from Dense + top-20 from BM25, then fuse rankings with **Reciprocal Rank Fusion (RRF)**:
   $$\text{RRF}(d) = \sum_{r \in \{\text{dense}, \text{bm25}\}} \frac{1}{k_{\text{rrf}} + \text{rank}_r(d)} \quad (k_{\text{rrf}} = 60)$$
3. **`hybrid_rerank`** — Take top-20 from Hybrid RRF, re-score `(query, chunk)` pairs using a local **Cross-Encoder Reranker** (e.g., `cross-encoder/ms-marco-MiniLM-L-6-v2` via `sentence-transformers` or FastEmbed), and return top-$k$.

### 4. Quantitative Retrieval & Generation Evaluation Harness (`evaluate.py`)
Compute and save a comparison table (`benchmark_report.md` or `.csv`) across `dense`, `hybrid`, and `hybrid_rerank` at `k = 5`:
- **Recall@5** (overall AND broken down by `semantic`, `exact_code`, `multi_hop` slices!)
- **MRR@5** (Mean Reciprocal Rank)
- **Median (p50) & p95 retrieval latency (ms)**
- **Refusal accuracy** on `unanswerable` queries (optional end-to-end generation pass with groundedness check)

---

## Strict Constraints
- Implement **Reciprocal Rank Fusion (RRF)** yourself in Python (do not hide it inside an opaque black-box wrapper).
- Never evaluate on the same synthetic phrasing you used to tune chunking without documenting it.
- Do not commit large binary vector DB files or `.env` secrets.

---

## Suggested Folder Layout
```text
labs/03-hybrid-rag-eval/
├── README.md
├── notes.md
├── requirements.txt
├── corpus/
├── dataset/
│   └── eval_set.jsonl
├── ingest.py
├── retriever.py
├── evaluate.py
├── benchmark_report.md   # Generated comparison table + your failure analysis
└── tests/
    └── test_rrf_and_chunking.py
```

---

## Acceptance Checklist
- [ ] Chunking unit tests verify overlap and max-length constraints on long sections.
- [ ] RRF unit tests verify exact score calculation and tie-breaking on a toy example.
- [ ] `evaluate.py` runs all 3 retrieval strategies and outputs Recall@5, MRR@5, slice breakdown (`exact_code` vs `semantic`), and p50/p95 latency.
- [ ] `benchmark_report.md` honestly analyzes **where reranking helped AND where it hurt or wasn't worth the latency**.

## 2-Minute Verbal Defense Gate (Answer Out Loud Before Moving On)
1. Why does pure dense retrieval struggle with exact codes like `FIN-03`, and how does BM25 + RRF fix it without requiring score normalization?
2. Explain the architectural difference between a **bi-encoder** (used in stage 1) and a **cross-encoder reranker** (used in stage 2), and why you can't run a cross-encoder over 100,000 chunks directly.
3. What is the difference between **Recall@5** and **MRR@5**, and why do slice-based metrics matter more than a single overall average?
4. When does HNSW (Approximate Nearest Neighbor) become necessary over brute-force NumPy cosine similarity?
