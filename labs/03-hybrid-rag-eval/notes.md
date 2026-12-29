# Lab 03: Hybrid RAG, Vector DB & Eval Harness — Learning Notes

**Date Started:** 2026-12-26  
**Date Completed:** 2026-12-29  

## 1. Key Concepts That Clicked
- **Overlapping chunks:** each window starts `size - overlap` words (the stride) after the last one, and repeats `overlap` words.
- **Section-first chunking:** document → sections → pieces → `Chunk` objects. The index counts across the whole document.
- **RRF:** ignore the raw scores and add `1 / (60 + rank)` from each list. A document missing from a list gets nothing from it.
- **Tie-breaking:** sort by `(-score, chunk_id)` so higher RRF scores come first and exact ties break deterministically by `chunk_id`.
- **`HybridRetriever.retrieve`:** routes `dense`, `bm25`, `hybrid`, and `hybrid_rerank`; maps `chunk_id → RetrievedChunk` via `by_id` to recover `.text`/`.metadata` after RRF, and keeps `candidate_pool` candidates before calling `self.rerank_fn` so a relevant chunk at rank 3+ isn't dropped before reranking.
- **`Recall@k`, `MRR@k` & `summarize_eval_results`:** Recall@k checks what fraction of expected chunks appeared anywhere in top `k`; MRR@k scores `1 / rank` of the *first* hit; `summarize_eval_results` skips empty `expected_chunk_ids` (unanswerable queries) so overall and per-category averages aren't skewed.
- **Live benchmark (`benchmark_report.md`, 16 docs → 43 chunks, 28 queries):** `hybrid` rescued `FIN-03` (where `dense` got `0.00`) at `19.8ms` p50, while equal-weight RRF hurt `semantic` MRR@5 (`0.950 → 0.675`). CPU cross-encoder reranking reached `1.000` Recall@5 / `0.951` MRR@5, but spiked p50 latency to `1,578.9ms` (~80× slower — over budget on CPU).

## 2. Bugs I Hit & How I Debugged Them
- **Bug:** My chunker broke when `overlap=0`. Chunks kept growing past `size`.
  - **Root Cause:** `curr[-0:]` is `curr[0:]`, which is the whole list.
  - **Fix:** `curr[size - overlap:]`, plus a `ValueError` for bad arguments.
- **Bug:** My RRF sort didn't handle ties properly.
  - **Root Cause:** It sorted lowest score first, and `bm25.index()` raises `ValueError` for a document that isn't in the list.
  - **Fix:** Negate the score and use `float("inf")` for missing documents.
- **Bug:** My loop printed single characters instead of word chunks.
  - **Root Cause:** I passed a string to my drill function `chunk()`, which expects a list of words.
  - **Fix:** Call `split_with_overlap()`, which takes a string.

## 3. My 2-Minute Plain-English Explanation (Without Looking at Code)
> *Draft. Rewrite in my own words once the lab is finished.*
>
> Before we can search documents, we cut them into small pieces. I cut at headings first, so each piece stays on one topic. If a section is too long, I slide a window over it and repeat a few words between pieces, so an idea sitting on the boundary is less likely to be lost. Later, two searches will rank those pieces: BM25 matches exact words and dense search matches meaning. RRF merges the two rankings using positions only.

## 4. Self-Check Gate
- [x] Wrote first draft myself (no blind copy-paste). *Every line of `ingest.py`, `retriever.py`, and `evaluate.py` written with guided step-by-step bites.*
- [x] All tests pass cleanly. *8 of 8 pass in Lab 03 (`38/38` across Labs 01–03).*
- [ ] Answered every Verbal Defense question in README.md out loud

## Still To Do
- Answer every Verbal Defense question in `README.md` out loud