# AI Engineering Lab

[![Python Labs CI](https://github.com/maadan-dev/ai-engineering-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/maadan-dev/ai-engineering-lab/actions/workflows/ci.yml)
[![Deploy AI Engineering Tracker to GitHub Pages](https://github.com/maadan-dev/ai-engineering-lab/actions/workflows/pages.yml/badge.svg)](https://maadan-dev.github.io/ai-engineering-lab/)

A single-track, zero-guesswork AI Engineering curriculum and hands-on build repository anchored on the **Hugging Face LLM Course** and **Hugging Face AI Agents Course**, interleaved with verified deep-links from **3Blue1Brown**, **Andrej Karpathy (Zero to Hero)**, **DeepLearning.AI**, and **Made With ML**.

## Interactive Learning Tracker (Mobile-Friendly)

Open the live single-platform tracker on GitHub Pages (works on phone & desktop, tracks your exact **"Next Up →"** step, both free Hugging Face Certificates, personal study notes, and lab self-checks):

- **Live Tracker URL:** https://maadan-dev.github.io/ai-engineering-lab/
- **Daily DSA Gym (Spaced Repetition):** https://maadan-dev.github.io/ai-engineering-lab/#dsa *(68 verified LeetCode problems across 10 interview patterns, including gentle Easy→Medium fear-buster ramps for Trees & Graphs, pattern mental models, and automatic anti-decay rewrite scheduling)*
- **Interactive Math for AI Visual Playground:** https://maadan-dev.github.io/ai-engineering-lab/playground.html *(100% client-side in-browser visualizer for Cosine Similarity, Softmax `+1000` stability, Cross-Entropy Log-Sum-Exp, and a live pure-JS `Value` autograd XOR MLP with `tanh()` ON/OFF toggle)*
- **Local Preview:** Open [`docs/index.html`](./docs/index.html) or [`docs/playground.html`](./docs/playground.html) directly in any browser (zero build step required).

> **Enabling GitHub Pages (one-time setup):** In your GitHub repo go to **Settings → Pages → Build and deployment → Source**, and choose **GitHub Actions** (this repo includes `.github/workflows/pages.yml` to deploy `docs/` automatically on every push to `main`). You can also choose **Deploy from a branch → `main` / `/docs`**.

---

## How This Lab Works (The 3 Anti-Guesswork Rules)

1. **Follow one linear track.** Open the tracker, read the short intro, click the single **"Open Exact Material →"** button, and check it off when done. No juggling 5 browser tabs.
2. **Write the first draft of every lab yourself.** Each folder in `labs/` contains a strict **build specification only (zero solution code)**. Official docs and print-debugging are encouraged; blindly pasting AI-generated files is not.
3. **Pass the 2-Minute Out-Loud Gate.** Do not check off a lab until you can explain its architecture, math, and failure modes out loud for 2 minutes without reading the code.

---

## Hands-On Labs Roadmap

```mermaid
flowchart LR
    L1["01 · Math & Autograd ✓"] --> L2["02 · ReAct Agent ✓"]
    L2 --> L3["03 · Hybrid RAG & Evals"]
    L3 --> L4["04 · PyTorch & MLflow"]
    L4 --> L5["05 · BPE & Mini-GPT"]
    L5 --> L6["06 · LoRA & FastAPI Serving"]
```

| # | Lab Folder | Anchored Courses & Concepts | What It Permanently Unlocks |
|---|---|---|---|
| **01** | [`labs/01-math-for-ai`](./labs/01-math-for-ai/README.md) | 3Blue1Brown (Linear Algebra, Backprop, GPT, Attention) + HF LLM Ch. 1 | Vectorized cosine similarity, numerically stable softmax, cross-entropy, and a scalar autograd engine in pure NumPy/Python |
| **02** | [`labs/02-agent-from-scratch`](./labs/02-agent-from-scratch/README.md) | HF AI Agents Course Units 0–2 + DeepLearning.AI LangGraph / MCP | Pure-Python ReAct/tool-calling agent loop (no LangChain) with strict schema validation, guardrails, and trace logs |
| **03** | [`labs/03-hybrid-rag-eval`](./labs/03-hybrid-rag-eval/README.md) | DeepLearning.AI Vector DBs + HF LLM Ch. 5 + HF Agents Units 3–4 (GAIA Cert) | Hybrid BM25 + dense search (RRF), persistent vector store, cross-encoder reranker, and quantitative Recall@k/MRR evals |
| **04** | [`labs/04-pytorch-mlflow`](./labs/04-pytorch-mlflow/README.md) | HF LLM Ch. 2–3 + Made With ML (Experiment Tracking & Evaluation) | Manual PyTorch training loops, reading loss curves, MLflow experiment tracking, and fixing underfitting/overfitting |
| **05** | [`labs/05-mini-gpt`](./labs/05-mini-gpt/README.md) | Karpathy Zero to Hero (Makemore, BPE Tokenizer, GPT) + HF LLM Ch. 6 | Byte-Pair Encoding (BPE) from scratch and a shape-annotated causal Transformer (`Q @ K.T / sqrt(d_k)`) in PyTorch |
| **06** | [`labs/06-lora-finetune`](./labs/06-lora-finetune/README.md) | HF LLM Ch. 11 (LoRA/SFT Cert) + Made With ML (Testing, Serving, CI/CD) | LoRA/QLoRA fine-tuning on Colab T4, base vs. fine-tuned benchmark, FastAPI serving, and `pytest` + GitHub Actions CI |

---

## Certificates Earned Along the Path

- **Hugging Face AI Agents Course Certificate** — Completed at the end of Module 3 (Units 0–4 + GAIA benchmark submission).
- **Hugging Face LLM Course Certificate** — Completed at the end of Module 6 (Chapters 1, 2, 3, 5, 6, 11 + Certification Exams).

---

## Repository Structure

```text
ai-engineering-lab/
├── docs/                  # Single-platform mobile-friendly Web UI (GitHub Pages)
│   ├── index.html
│   ├── playground.html    # Interactive Math for AI Visual Playground (0 backend)
│   ├── styles.css
│   ├── playground.css
│   ├── curriculum.js      # 6 Modules, 35 verified linear steps & build specs
│   ├── dsa-curriculum.js  # 68 verified LeetCode problems across 10 patterns
│   ├── app.js             # Progress tracker, Next-Up engine, DSA spaced repetition
│   └── playground.js      # Pure-JS Value autograd XOR MLP, Cosine, Softmax, CE
├── labs/                  # Build specs + starter stubs + offline pytest suites (0 solutions!)
│   ├── 01-math-for-ai/
│   ├── 02-agent-from-scratch/
│   ├── 03-hybrid-rag-eval/
│   ├── 04-pytorch-mlflow/
│   ├── 05-mini-gpt/
│   └── 06-lora-finetune/
└── .github/workflows/
    └── pages.yml          # Auto-deploy docs/ to GitHub Pages
```
