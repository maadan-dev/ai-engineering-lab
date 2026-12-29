# Lab 03 Benchmark Report: Hybrid RAG Retrieval Evaluation

## Setup
- **Corpus:** 16 Markdown documents → **43 chunks** (`max_words=120`, `overlap_words=20` via `ingest.load_corpus_chunks`)
- **Evaluation set:** 28 queries (`exact_code=8`, `semantic=10`, `multi_hop=6`, `unanswerable=4`)
- **Dense model:** `BAAI/bge-small-en-v1.5` (`fastembed` ONNX + `faiss.IndexFlatIP`, L2-normalized)
- **Lexical index:** `BM25Okapi` (`rank-bm25`, code-preserving regex tokenizer)
- **Cross-Encoder reranker:** `Xenova/ms-marco-MiniLM-L-6-v2` (`fastembed` ONNX)
- **Fusion params:** `k_rrf=60`, `candidate_pool=20`, `top_k=5`
- **Cold index build time:** 111.32s (includes model load/embed)

## Overall Retrieval Metrics (k = 5)

> Unanswerable queries (empty `expected_chunk_ids`) are excluded from Recall@5/MRR@5 averages and included only in latency measurements.

| Mode | Queries Scored | Recall@5 | MRR@5 | p50 Latency (ms) | p95 Latency (ms) |
| :--- | ---: | ---: | ---: | ---: | ---: |
| `dense` | 24 | 0.958 | 0.917 | 18.0 | 32.1 |
| `bm25` | 24 | 0.750 | 0.740 | 0.7 | 1.1 |
| `hybrid` | 24 | 0.979 | 0.823 | 19.8 | 31.6 |
| `hybrid_rerank` | 24 | 1.000 | 0.951 | 1578.9 | 1820.9 |

## Slice Breakdown by Query Category (Recall@5 / MRR@5)

| Category | n | `dense` | `bm25` | `hybrid` | `hybrid_rerank` |
| :--- | ---: | :---: | :---: | :---: | :---: |
| `exact_code` | 8 | 0.875 / 0.875 | 1.000 / 0.906 | 1.000 / 0.938 | 1.000 / 0.938 |
| `multi_hop` | 6 | 1.000 / 0.917 | 0.833 / 0.917 | 0.917 / 0.917 | 1.000 / 1.000 |
| `semantic` | 10 | 1.000 / 0.950 | 0.500 / 0.500 | 1.000 / 0.675 | 1.000 / 0.933 |

## Notable Per-Query Differences (Top-3 Retrieved IDs)

- **[exact_code]** "What is FIN-03?" (expected: `['01_travel_expenses::chunk_1']`)
  - `dense`: R@5=0.00, MRR@5=0.00 → `['01_travel_expenses::chunk_2', '06_billing_and_sla::chunk_1', '08_deployment_pipeline::chunk_2']`
  - `bm25`: R@5=1.00, MRR@5=0.25 → `['01_travel_expenses::chunk_2', '07_database_backups::chunk_0', '13_vendor_procurement::chunk_1']`
  - `hybrid`: R@5=1.00, MRR@5=0.50 → `['01_travel_expenses::chunk_2', '01_travel_expenses::chunk_1', '02_incident_runbooks::chunk_2']`
  - `hybrid_rerank`: R@5=1.00, MRR@5=0.50 → `['01_travel_expenses::chunk_2', '01_travel_expenses::chunk_1', '06_billing_and_sla::chunk_1']`
- **[semantic]** "How do I get my food paid back on a work trip?" (expected: `['01_travel_expenses::chunk_1']`)
  - `dense`: R@5=1.00, MRR@5=1.00 → `['01_travel_expenses::chunk_1', '01_travel_expenses::chunk_3', '01_travel_expenses::chunk_2']`
  - `bm25`: R@5=0.00, MRR@5=0.00 → `['12_pto_and_leave::chunk_0', '01_travel_expenses::chunk_2', '12_pto_and_leave::chunk_1']`
  - `hybrid`: R@5=1.00, MRR@5=0.33 → `['01_travel_expenses::chunk_2', '12_pto_and_leave::chunk_0', '01_travel_expenses::chunk_1']`
  - `hybrid_rerank`: R@5=1.00, MRR@5=1.00 → `['01_travel_expenses::chunk_1', '01_travel_expenses::chunk_2', '12_pto_and_leave::chunk_0']`
- **[semantic]** "Can I ask for my money back if I cancel a yearly plan quickly?" (expected: `['06_billing_and_sla::chunk_2']`)
  - `dense`: R@5=1.00, MRR@5=1.00 → `['06_billing_and_sla::chunk_2', '06_billing_and_sla::chunk_1', '13_vendor_procurement::chunk_1']`
  - `bm25`: R@5=0.00, MRR@5=0.00 → `['08_deployment_pipeline::chunk_1', '02_incident_runbooks::chunk_3', '08_deployment_pipeline::chunk_0']`
  - `hybrid`: R@5=1.00, MRR@5=0.33 → `['12_pto_and_leave::chunk_0', '15_hardware_replacement::chunk_1', '06_billing_and_sla::chunk_2']`
  - `hybrid_rerank`: R@5=1.00, MRR@5=1.00 → `['06_billing_and_sla::chunk_2', '12_pto_and_leave::chunk_0', '06_billing_and_sla::chunk_1']`
- **[semantic]** "What should a client do when throttled and told to slow down?" (expected: `['05_api_rate_limits::chunk_0']`)
  - `dense`: R@5=1.00, MRR@5=1.00 → `['05_api_rate_limits::chunk_0', '05_api_rate_limits::chunk_1', '09_support_escalation::chunk_0']`
  - `bm25`: R@5=0.00, MRR@5=0.00 → `['08_deployment_pipeline::chunk_1', '01_travel_expenses::chunk_3', '01_travel_expenses::chunk_1']`
  - `hybrid`: R@5=1.00, MRR@5=0.33 → `['05_api_rate_limits::chunk_1', '08_deployment_pipeline::chunk_1', '05_api_rate_limits::chunk_0']`
  - `hybrid_rerank`: R@5=1.00, MRR@5=0.33 → `['08_deployment_pipeline::chunk_1', '05_api_rate_limits::chunk_1', '05_api_rate_limits::chunk_0']`
- **[semantic]** "How fast does someone answer when the whole site is down?" (expected: `['09_support_escalation::chunk_0']`)
  - `dense`: R@5=1.00, MRR@5=0.50 → `['05_api_rate_limits::chunk_1', '09_support_escalation::chunk_0', '05_api_rate_limits::chunk_0']`
  - `bm25`: R@5=0.00, MRR@5=0.00 → `['03_auth_and_security::chunk_1', '01_travel_expenses::chunk_3', '02_incident_runbooks::chunk_1']`
  - `hybrid`: R@5=1.00, MRR@5=0.50 → `['07_database_backups::chunk_0', '09_support_escalation::chunk_0', '05_api_rate_limits::chunk_1']`
  - `hybrid_rerank`: R@5=1.00, MRR@5=1.00 → `['09_support_escalation::chunk_0', '05_api_rate_limits::chunk_1', '05_api_rate_limits::chunk_0']`
- **[semantic]** "When a customer asks us to erase all their personal data, what is our deadline?" (expected: `['14_data_retention::chunk_0']`)
  - `dense`: R@5=1.00, MRR@5=1.00 → `['14_data_retention::chunk_0', '15_hardware_replacement::chunk_1', '05_api_rate_limits::chunk_2']`
  - `bm25`: R@5=0.00, MRR@5=0.00 → `['07_database_backups::chunk_0', '01_travel_expenses::chunk_3', '10_onboarding_checklist::chunk_1']`
  - `hybrid`: R@5=1.00, MRR@5=0.25 → `['13_vendor_procurement::chunk_1', '07_database_backups::chunk_0', '06_billing_and_sla::chunk_1']`
  - `hybrid_rerank`: R@5=1.00, MRR@5=1.00 → `['14_data_retention::chunk_0', '13_vendor_procurement::chunk_1', '06_billing_and_sla::chunk_1']`
- **[multi_hop]** "When production crashes with ERR-4092, how fast must on-call acknowledge it and how do we scale ingestion workers?" (expected: `['02_incident_runbooks::chunk_0', '09_support_escalation::chunk_0']`)
  - `dense`: R@5=1.00, MRR@5=1.00 → `['02_incident_runbooks::chunk_0', '09_support_escalation::chunk_0', '02_incident_runbooks::chunk_1']`
  - `bm25`: R@5=0.50, MRR@5=1.00 → `['02_incident_runbooks::chunk_0', '09_support_escalation::chunk_1', '10_onboarding_checklist::chunk_0']`
  - `hybrid`: R@5=0.50, MRR@5=1.00 → `['02_incident_runbooks::chunk_0', '02_incident_runbooks::chunk_2', '16_model_eval_standards::chunk_1']`
  - `hybrid_rerank`: R@5=1.00, MRR@5=1.00 → `['02_incident_runbooks::chunk_0', '02_incident_runbooks::chunk_1', '08_deployment_pipeline::chunk_0']`
- **[multi_hop]** "Who signs a $30,000 SaaS vendor agreement, and what invoice code handles SLA credit disputes?" (expected: `['13_vendor_procurement::chunk_2', '06_billing_and_sla::chunk_1']`)
  - `dense`: R@5=1.00, MRR@5=0.50 → `['13_vendor_procurement::chunk_0', '06_billing_and_sla::chunk_1', '13_vendor_procurement::chunk_2']`
  - `bm25`: R@5=0.50, MRR@5=0.50 → `['13_vendor_procurement::chunk_0', '06_billing_and_sla::chunk_1', '06_billing_and_sla::chunk_0']`
  - `hybrid`: R@5=1.00, MRR@5=0.50 → `['13_vendor_procurement::chunk_0', '06_billing_and_sla::chunk_1', '06_billing_and_sla::chunk_0']`
  - `hybrid_rerank`: R@5=1.00, MRR@5=1.00 → `['06_billing_and_sla::chunk_1', '13_vendor_procurement::chunk_0', '13_vendor_procurement::chunk_2']`

## Failure Analysis & Engineering Takeaways

1. **Where `hybrid` rescued `dense` (`exact_code` slice):** On `"What is FIN-03?"`, `dense` missed the expected chunk completely (`R@5 = 0.00, MRR@5 = 0.00`). `bm25` caught the exact `FIN-03` token (`R@5 = 1.00, MRR@5 = 0.25`), and `hybrid` RRF lifted `01_travel_expenses::chunk_1` to rank #2 (`R@5 = 1.00, MRR@5 = 0.50`). Across all 8 `exact_code` queries, `hybrid` pushed Recall@5 from `0.875 → 1.000` and MRR@5 from `0.875 → 0.938` — a gap the overall average alone would have hidden.
2. **Where equal-weight RRF hurt (`semantic` slice):** On paraphrased queries like *"How do I get my food paid back on a work trip?"*, `bm25` scored `0.00` and injected irrelevant travel/PTO chunks into the top ranks. Because 50/50 RRF weighted both lists equally, `hybrid`'s `semantic` MRR@5 dropped from `0.950 → 0.675`, dragging overall MRR@5 below `dense` (`0.823` vs `0.917`).
3. **Cross-Encoder quality vs. CPU latency trade-off (`hybrid_rerank`):** Reranking achieved `1.000` Recall@5 and `0.951` MRR@5 overall — recovering `semantic` MRR@5 from `0.675 → 0.933` and lifting `multi_hop` to `1.000 / 1.000`, while adding **zero** extra gain on `exact_code` (`1.000 / 0.938` unchanged). However, running `Xenova/ms-marco-MiniLM-L-6-v2` over 20 candidates on CPU spiked p50 latency from `19.8 ms → 1,578.9 ms` (~80× slower, p95 `1,820.9 ms`), violating the `EVAL-09` latency budget (`p50 < 80 ms, p95 < 250 ms`). **Production decision:** On CPU, ship `hybrid` (~20 ms) and tune weighted RRF (favoring dense over BM25) rather than paying ~1.58s for a 20-candidate CPU cross-encoder; enable reranking only on GPU or with a smaller candidate pool (e.g., top-8).
