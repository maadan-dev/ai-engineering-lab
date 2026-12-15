# Lab 06 Head-to-Head Benchmark: Base Model vs. LoRA Fine-Tuned

Run the exact same `eval_benchmark.py` on your untouched `dataset/eval.jsonl` split before and after LoRA fine-tuning.

| Metric | Base Model (Zero-Shot) | Base Model (Few-Shot) | LoRA Fine-Tuned | Delta (LoRA vs. Base) |
|---|---|---|---|---|
| Valid JSON Schema Rate (%) | — | — | — | — |
| Department Accuracy / F1 | — | — | — | — |
| Priority Accuracy | — | — | — | — |
| Avg Latency (ms) | — | — | — | — |
| Trainable Parameters (%) | 0% | 0% | `< 2%` | — |

## Honest Failure Analysis
- Where did LoRA clearly outperform prompting?
- Where did the fine-tuned model still make errors?
- Hardware used (e.g., Colab T4 16GB), rank `r`, `lora_alpha`, `target_modules`, VRAM peak, and wall-clock training time:
