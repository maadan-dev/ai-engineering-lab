# Lab 01: Math for AI (`01-math-for-ai`)

> **Rule:** This file is a **build specification only** — no solution code is included. Write the first draft yourself using Python + NumPy, run your own tests, and only use AI afterwards to review your code and quiz your understanding.

## Goal
Bridge your mathematics foundation directly to modern AI systems by implementing the four mathematical engines inside every neural network and LLM — **vectorized cosine similarity**, **numerically stable softmax**, **cross-entropy loss**, and a **scalar backpropagation (autograd) engine** — from scratch without PyTorch or scikit-learn.

## Prerequisites (Complete in Tracker First)
- `M1.1` 3Blue1Brown: Vectors, Matrix Multiplication & Dot Products
- `M1.2` 3Blue1Brown: Neural Networks, Gradient Descent & Backpropagation
- `M1.3` 3Blue1Brown: Visual Intro to GPT
- `M1.4` 3Blue1Brown: Attention Step-by-Step
- `M1.5` & `M1.6` Hugging Face LLM Course Chapter 1 + Certification Quiz
- Optional video companion while building Part D: Karpathy *Neural Networks: Zero to Hero* Lecture 1 (`micrograd`)

---

## What You Must Build

### Part A — Vectorized Cosine Similarity (`similarity.py`)
1. Implement `cosine_similarity_matrix(corpus: np.ndarray, query: np.ndarray) -> np.ndarray`:
   - `corpus` has shape `(N, D)`, `query` has shape `(D,)`.
   - Return shape `(N,)` using **pure vectorized NumPy** (zero Python `for` loops over `N`).
   - Handle zero-norm vectors safely (no `NaN` or division-by-zero crash — define and document your behavior).
2. Implement `top_k_indices(scores: np.ndarray, k: int) -> np.ndarray`:
   - Return the indices of the highest `k` scores in descending order.
   - Validate edge cases (`k <= 0`, `k > len(scores)`).
3. Assert every intermediate array shape in your tests so `(N, D) @ (D,) -> (N,)` is burned into muscle memory.

### Part B — Numerically Stable Softmax & Temperature (`activations.py`)
1. Implement `softmax(logits: np.ndarray, temperature: float = 1.0, axis: int = -1) -> np.ndarray`:
   - Subtract `max(logits)` along `axis` before `np.exp(...)` so inputs like `[1000.0, 1001.0, 999.0]` do **not** overflow to `inf`/`NaN`.
   - Support both 1D `(V,)` and 2D batched `(B, V)` arrays.
   - Support `temperature > 0` (raise `ValueError` if `temperature <= 0`).
2. Write a short experiment script demonstrating how `temperature = 0.2`, `1.0`, and `2.0` reshape the exact same logits vector.

### Part C — Cross-Entropy Loss (`losses.py`)
1. Implement `cross_entropy_loss(logits: np.ndarray, target_index: int) -> float` (and a batched version for `(B, V)` + `(B,)` integer labels).
2. Compute it numerically stably (using log-sum-exp, not `log(softmax(x))` directly) so extremely confident wrong predictions don't produce `-inf`/`NaN`.
3. Verify numerically: for a vocabulary of size `V = 10` with uniform random logits (`all zeros`), confirm the loss equals $\ln(10) \approx 2.3026$.

### Part D — Scalar Autograd Engine (`autograd.py`)
1. Build a `Value` class that wraps a single Python `float` and tracks:
   - `data`, `grad`, `_prev` (children in the computation graph), and `_backward` (local chain-rule closure).
2. Support at least these operations:
   - Addition (`+`), Multiplication (`*`), Power (`**`), Negation (`-`), Subtraction (`-`), Division (`/`), and `tanh()`.
3. Implement `.backward()` using **topological sort** over the DAG so gradients accumulate cleanly (`+=`, not `=`, whenever a node is used multiple times!).
4. Use your `Value` engine to build a tiny 2-layer MLP (e.g., 2 inputs → 4 hidden → 1 output) and train it with vanilla gradient descent on a 4-point toy dataset (like XOR or a simple binary pattern) until the loss drops clearly toward 0.

---

## Strict Constraints
- **Allowed libraries:** Python standard library, `numpy`, `pytest` (optional `matplotlib` for plotting loss).
- **Forbidden libraries:** `torch`, `tensorflow`, `jax`, `scikit-learn`, `scipy`.
- **No `for` loops** inside `cosine_similarity_matrix` or `softmax`.
- Verify your `autograd.py` gradients against **numerical finite differences**:
  $$\frac{f(x + h) - f(x - h)}{2h} \quad (h = 10^{-6})$$

---

## Suggested Folder Layout
```text
labs/01-math-for-ai/
├── README.md          # This build spec
├── notes.md           # Your reflection & 2-minute explanation
├── similarity.py
├── activations.py
├── losses.py
├── autograd.py
├── train_toy_mlp.py
└── tests/
    └── test_math_lab.py
```

---

## Quick Start (Test-Driven Workflow)
Activate `.venv` (or run directly with `.\.venv\Scripts\pytest`) and turn the tests green one bite at a time:
```powershell
.\.venv\Scripts\pytest labs/01-math-for-ai -k PartA
.\.venv\Scripts\pytest labs/01-math-for-ai -k PartB
.\.venv\Scripts\pytest labs/01-math-for-ai -k PartC
.\.venv\Scripts\pytest labs/01-math-for-ai -k PartD
.\.venv\Scripts\pytest labs/01-math-for-ai -v
```

---

## Acceptance Checklist
- [ ] `pytest` passes all unit tests (shapes, overflow stability, zero-vector safety, uniform cross-entropy $\approx \ln(V)$).
- [ ] `autograd.py` matches finite-difference numerical gradients within `1e-5` on a multi-branch expression where the same variable is reused (`x * x + x`).
- [ ] `train_toy_mlp.py` converges smoothly and prints decreasing loss over epochs.
- [ ] `notes.md` is filled out with bugs you hit and your own plain-English summary.

## 2-Minute Verbal Defense Gate (Answer Out Loud Before Moving On)
1. Why do we subtract `max(logits)` inside softmax, and why doesn't that change the output probabilities mathematically?
2. What is the exact meaning of cross-entropy loss when a model assigns probability `0.01` vs. `0.90` to the correct next token?
3. Why does `grad += ...` (accumulation) matter in backpropagation instead of `grad = ...`?
4. In `cosine_similarity_matrix`, what are the exact shapes at every step when `N = 48` and `D = 384`?
