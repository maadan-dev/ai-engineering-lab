# Lab 06: LoRA Fine-Tuning, Benchmark & Production MLOps Gate (`06-lora-finetune`)

> **Rule:** This file is a **build specification only** — no solution code is included. This capstone ties together your entire AI Engineering stack: linear algebra (`LoRA`), Hugging Face fine-tuning, rigorous evaluation, FastAPI serving, behavioral testing, and GitHub Actions CI.

## Goal
Fine-tune a small open-weight LLM (e.g., **1B–3B** parameters like `Qwen2.5-1.5B-Instruct` or `Llama-3.2-1B-Instruct`) using **LoRA / QLoRA** (`peft` + `trl`) on a free Google Colab T4 GPU for a concrete **strict structured-output / domain classification task**, prove quantitatively whether LoRA actually beat base-model prompting on a held-out evaluation set, and wrap your inference/eval pipeline in production MLOps tests + CI.

## Prerequisites (Complete in Tracker First)
- `M6.1` HF LLM Course Ch. 11: Chat Templates & `SFTTrainer`
- `M6.2` HF LLM Course Ch. 11: LoRA (Low-Rank Adaptation) & Evaluation (+ DeepLearning.AI Fine-Tuning LLMs)
- `M6.3` HF LLM Course Ch. 11 Exam (Earn HF LLM Course Certificate!)
- `M6.4` Made With ML: Testing ML Systems & Serving
- `M6.5` Made With ML: CI/CD & Monitoring

---

## What You Must Build

### 1. Focused Structured-Output Dataset (`dataset/`)
Pick a crisp task where strict format + domain consistency matters (so you can grade outputs **objectively**, not by vibes!):
- Examples:
  - Support ticket router → strict JSON `{"department": "...", "priority": "low|medium|high", "requires_escalation": true|false, "summary": "..."}`
  - Resume/Job skill extractor → strict JSON with normalized schema
  - Policy/SQL/tool-call JSON formatter
- Prepare **300–1,000 clean examples**, split into `train.jsonl` (80%) and **untouched `eval.jsonl`** (20%, at least 60–100 examples).
- Format every example cleanly using the target model's **official chat template** (`tokenizer.apply_chat_template`).

### 2. Baseline First — Prompted Base Model (`eval_benchmark.py`)
Before training anything, evaluate the **untuned base model** (zero-shot and/or few-shot) on `eval.jsonl` and record:
- **Valid JSON Schema Rate (%)** — % of outputs that parse and pass Pydantic validation on the first try
- **Exact Field Accuracy / Macro-F1** — objective task accuracy
- **Average output tokens & latency**

### 3. LoRA / QLoRA Fine-Tuning (`train_lora.ipynb` or `train_lora.py`)
Run on free Google Colab T4 (or local GPU):
- Load the base model (4-bit NF4 quantization via `bitsandbytes` if needed for VRAM).
- Configure `LoraConfig` explicitly and document **why** you chose each parameter:
  - Rank `r` (e.g., `8` or `16`), `lora_alpha`, `lora_dropout`, and `target_modules` (e.g., `q_proj`, `k_proj`, `v_proj`, `o_proj`).
- Print trainable parameters vs. total parameters (confirm `< 2%` trainable parameters — connect this directly to $\Delta W = B A$!).
- Train with `SFTTrainer`, log train/eval loss, and save only the lightweight **LoRA adapter weights** (or push adapter to your Hugging Face Hub profile!).

### 4. Head-to-Head Benchmark (`BENCHMARK.md`)
Run the **exact same `eval_benchmark.py`** on your LoRA-adapted model and publish a clean comparison table:

| Metric | Base Model (Zero-Shot) | Base Model (Few-Shot) | LoRA Fine-Tuned | Delta |
|---|---|---|---|---|
| Valid Schema Rate | ... | ... | ... | ... |
| Task Accuracy / F1 | ... | ... | ... | ... |
| Avg Latency (ms) | ... | ... | ... | ... |

Include honest failure analysis: where did the fine-tuned model still make mistakes?

### 5. Production Serving + Behavioral Testing + CI Gate (`api.py` + `tests/`)
Applying **Made With ML** discipline:
- Wrap inference behind a clean **FastAPI** endpoint with Pydantic request/response contracts (supporting a mock/stub mode for fast CPU CI).
- Write **3 types of ML tests** with `pytest`:
  1. **Code/Contract tests:** Schema validation, error handling, chat-template formatting.
  2. **Data tests:** Verify `train.jsonl` and `eval.jsonl` have zero duplicate leakage, valid labels, and non-empty fields.
  3. **Behavioral tests (Minimum Functionality / Invariance / Directional):** Verify whitespace/casing invariance, edge-case inputs, and schema compliance.
- Add a GitHub Actions workflow check (or run command) that executes linting + `pytest` automatically.

---

## Strict Constraints
- **Never commit full model weights** (`*.safetensors`, `*.bin`) to Git — push adapters to Hugging Face Hub or keep weights gitignored.
- You MUST measure the **prompted base model first** — never claim fine-tuning helped without a controlled baseline!
- Document your VRAM usage, training time, and LoRA parameter count calculation by hand in `notes.md`.

---

## Suggested Folder Layout
```text
labs/06-lora-finetune/
├── README.md
├── notes.md
├── BENCHMARK.md
├── requirements.txt
├── dataset/
│   ├── train.jsonl
│   └── eval.jsonl
├── schemas.py
├── train_lora.ipynb    # Colab T4 notebook (cleaned outputs)
├── eval_benchmark.py
├── api.py
└── tests/
    ├── test_data_quality.py
    └── test_api_and_behavior.py
```

---

## Acceptance Checklist
- [ ] Zero train/eval data leakage verified by automated test.
- [ ] LoRA adapter trains cleanly on free Colab T4 with `< 2%` trainable parameters.
- [ ] `BENCHMARK.md` reports honest Base vs. LoRA numbers on identical `eval.jsonl` examples.
- [ ] `pytest` passes all data, contract, and behavioral tests offline in CI.
- [ ] Optional portfolio bonus: LoRA adapter + Model Card published to your Hugging Face Hub profile.

## 2-Minute Verbal Defense Gate (Answer Out Loud Before Moving On)
1. Using exact matrix dimensions (e.g., $W \in \mathbb{R}^{4096 \times 4096}$, $r = 8$), explain how LoRA reduces trainable parameters by >200× and why `B` is initialized to zero while `A` is initialized randomly.
2. What is the difference between **LoRA** and **QLoRA**, and what trade-off does 4-bit NF4 quantization introduce?
3. When should you **NOT** fine-tune (use RAG or prompting instead), and when does fine-tuning actually pay off?
4. Explain the difference between **invariance**, **directional**, and **minimum functionality** behavioral tests in ML systems.
