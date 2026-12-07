# Lab 04: PyTorch Training Loop & MLflow Experiment Lab (`04-pytorch-mlflow`)

> **Rule:** This file is a **build specification only** — no solution code is included. Write a manual PyTorch training loop yourself (no `Trainer` magic for the core loop) so gradients, loss curves, and overfitting diagnostics become second nature.

## Goal
Build a reproducible **PyTorch classification pipeline** with a hand-written training/validation loop, track every experiment systematically in **MLflow**, intentionally reproduce and diagnose **underfitting** and **overfitting**, and systematically improve generalization.

## Prerequisites (Complete in Tracker First)
- `M4.1` HF LLM Course Ch. 2: Behind the Pipeline, Models & Tokenizers
- `M4.2` HF LLM Course Ch. 2 Quiz & Ch. 3: Data Processing + Trainer API
- `M4.3` HF LLM Course Ch. 3: Full PyTorch Training Loop & Learning Curves
- `M4.4` Made With ML: Experiment Tracking & Evaluation

---

## What You Must Build

### 1. Reproducible Data Pipeline (`data.py`)
- Pick a clean multi-class text classification dataset (e.g., `ag_news` subset via Hugging Face `datasets` or a clean local CSV/JSONL with 4+ classes and 2,000–5,000 rows so CPU or free Colab runs fast).
- Create **stratified** `train / val / test` splits (e.g., 70% / 15% / 15%) with a fixed random seed.
- **Zero data leakage:** fit any vocabulary/vectorizer/tokenizer statistics **only on `train`**, never on `val` or `test`.
- Build PyTorch `Dataset` + `DataLoader` with dynamic batching/padding (`collate_fn`).

### 2. PyTorch Model & Manual Training Loop (`model.py` & `train.py`)
- Build an `nn.Module` text classifier (e.g., `EmbeddingBag` / `Embedding + MeanPool + Linear + Dropout` OR fine-tuning a tiny pretrained encoder like `distilbert-base-uncased` / `prajjwal1/bert-tiny`).
- Write the training loop **explicitly by hand**:
  - `model.train()` vs `model.eval()` + `with torch.no_grad():`
  - `optimizer.zero_grad()` → `logits = model(...)` → `loss = criterion(logits, labels)` → `loss.backward()` → gradient clipping (`clip_grad_norm_`) → `optimizer.step()` → LR scheduler step.
- Implement early stopping based on validation loss and save the best checkpoint locally (ignored by Git).

### 3. Controlled MLflow Experiments (`experiments`)
Log at least **4 named runs** to local **MLflow** (`mlflow ui`) with hyperparameters, epoch-by-epoch `train_loss`, `val_loss`, `val_macro_f1`, confusion matrix image, and per-class F1 breakdown:
1. **`run-01-sanity-overfit-1-batch`** — Intentionally overfit a **single tiny batch (16 examples)** to near-zero loss (`< 0.05`). *(Classic deep learning debugging sanity check — proves your model & gradients actually work!)*
2. **`run-02-underfit`** — Intentionally underfit (e.g., too tiny model / too high regularization / too low learning rate) and inspect the train vs. val loss curves.
3. **`run-03-overfit`** — Intentionally overfit (high capacity, zero dropout, zero weight decay, many epochs) so `train_loss` keeps dropping while `val_loss` rises.
4. **`run-04-regularized-best`** — Fix generalization using dropout, weight decay (`AdamW`), learning rate scheduling, and early stopping — then evaluate **once** on the untouched `test` split!

### 4. Error Analysis (`error_analysis.py`)
- Print/save the **top 10 highest-confidence mistakes** on the validation set (`true_label`, `predicted_label`, `confidence`, `text snippet`).
- Categorize why the model failed (ambiguous label? rare vocabulary? truncation?).

---

## Strict Constraints
- Write the core PyTorch training & validation loop yourself (do not use Hugging Face `Trainer` or PyTorch Lightning for `train.py`).
- Never tune hyperparameters on the `test` split — touch `test` **once** at the very end.
- Add `mlruns/` and model checkpoints (`*.pt`) to `.gitignore` — commit only code, configs, and your `EXPERIMENT_LOG.md` summary table.

---

## Suggested Folder Layout
```text
labs/04-pytorch-mlflow/
├── README.md
├── notes.md
├── EXPERIMENT_LOG.md   # Summary table of all 4+ MLflow runs & lessons learned
├── requirements.txt
├── data.py
├── model.py
├── train.py
├── error_analysis.py
└── tests/
    └── test_data_and_model.py
```

---

## Acceptance Checklist
- [ ] `pytest` verifies tensor shapes, zero train/val/test overlap (no leakage), and a 1-step forward+backward pass updates model weights.
- [ ] All 4 runs are logged cleanly in MLflow and summarized in `EXPERIMENT_LOG.md` with train loss, val loss, macro-F1, and final test macro-F1.
- [ ] `error_analysis.py` outputs concrete failure examples and `notes.md` explains what you discovered.

## 2-Minute Verbal Defense Gate (Answer Out Loud Before Moving On)
1. Why is "overfit a single batch to zero loss" the very first sanity check ML engineers run on a new neural network?
2. What exact bugs happen if you forget `optimizer.zero_grad()`, forget `model.eval()`, or forget `torch.no_grad()`?
3. Looking at a train-loss vs. val-loss curve, how do you immediately distinguish underfitting from overfitting — and what levers fix each?
4. Why is **Macro-F1** often more honest than raw accuracy on multi-class datasets?
