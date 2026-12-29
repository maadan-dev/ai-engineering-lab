# Model Evaluation and Retrieval Quality Standards

## Offline Retrieval Release Gates
Before promoting any new embedding model, chunking strategy, or reranker to production RAG traffic, engineers must benchmark candidates on the frozen golden evaluation set across `semantic`, `exact_code`, and `multi_hop` slices. Minimum passing thresholds are `Recall@5 >= 0.85` overall, `Recall@5 >= 0.90` on `exact_code` queries, and `MRR@5 >= 0.70`. An aggregate score improvement must never mask a regression larger than 0.05 on any individual query slice.

## Latency Budgets and Sign-Off Code EVAL-09
Production retrieval must hold median (p50) latency under 80 ms and p95 latency under 250 ms including optional reranking. Changes that meet quality gates and latency budgets receive release sign-off code `EVAL-09` from the AI Platform Lead before canary rollout begins.
