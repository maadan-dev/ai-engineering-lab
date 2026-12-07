# Lab 05: Mini BPE Tokenizer & GPT Transformer From Scratch (`05-mini-gpt`)

> **Rule:** This file is a **build specification only** — no solution code is included. Coding causal self-attention and BPE tokenization with your own hands eliminates all mystery about how modern LLMs work forever.

## Goal
Build two foundational LLM components completely from scratch in Python & PyTorch:
1. A working **Byte-Pair Encoding (BPE) Tokenizer** (`train`, `encode`, `decode`).
2. A clean, shape-annotated **decoder-only GPT Transformer** implementing multi-head causal self-attention (`Q @ K.T / sqrt(d_k)`), positional embeddings, residual connections, LayerNorm, and autoregressive text generation (`temperature` + `top-k` sampling).

## Prerequisites (Complete in Tracker First)
- `M5.1` Karpathy Lectures 2 & 3: Language Modeling, Bigrams & MLP (`makemore`)
- `M5.2` Karpathy Lecture 8 + HF LLM Course Ch. 6: Byte-Pair Encoding (BPE) Tokenizers
- `M5.3` Karpathy Lecture 7: Let's Build GPT From Scratch

---

## What You Must Build

### Part A — Byte-Pair Encoding (BPE) Tokenizer (`bpe.py`)
Implement a `BasicBPETokenizer` class operating on UTF-8 bytes (`0..255`):
1. `train(text: str, vocab_size: int)`:
   - Start with the 256 raw byte tokens.
   - Repeatedly count adjacent token pairs, pick the most frequent pair, mint a new token ID (`256, 257, ...`), merge all occurrences, and record the merge rule until `vocab_size` is reached.
2. `encode(text: str) -> list[int]`:
   - Convert text to UTF-8 bytes and apply learned merges in exact training priority order.
3. `decode(ids: list[int]) -> str`:
   - Expand token IDs back to bytes and decode UTF-8 (`errors="replace"`).
4. **Test requirement:** Confirm lossless round-trip `decode(encode(s)) == s` on unseen strings (including punctuation, numbers, and emojis), and measure compression ratio (`len(raw_bytes) / len(encoded_ids)`).

### Part B — Causal Multi-Head Self-Attention & Mini GPT (`gpt.py`)
Implement a clean, modular PyTorch GPT (`nn.Module`) with explicit tensor-shape comments on every major line (`B` = batch, `T` = sequence length, `C` = embedding dim, `nh` = num heads, `hs` = head size):
1. **Token Embedding Table + Positional Embedding Table** (`nn.Embedding`).
2. **Causal Self-Attention (`CausalSelfAttention`):**
   - Project `x` into `Q`, `K`, `V`.
   - Compute scaled dot-product scores: `(Q @ K.transpose(-2, -1)) * (hs ** -0.5)`.
   - Apply a **lower-triangular causal mask** (registered buffer `tril`) filling future positions with `-inf` BEFORE softmax so token `t` can **never** attend to token `t + 1`.
   - Apply softmax, dropout, multiply by `V`, concatenate heads, and project out.
3. **Transformer Block (`Block`):**
   - Pre-LayerNorm (`x = x + attn(ln1(x))` and `x = x + mlp(ln2(x))`).
   - Feed-forward MLP with `4 * C` hidden dimension and `GELU`.
4. **Language Model Head & Autoregressive Generation (`generate`):**
   - Compute cross-entropy loss when `targets` are supplied.
   - Implement `generate(idx, max_new_tokens, temperature=1.0, top_k=None)` that crops context to `block_size`, applies temperature scaling and optional top-k filtering, samples from softmax probabilities, and appends token-by-token.

### Part C — Train & Sample (`train_gpt.py`)
- Train your mini GPT on a small public text corpus (e.g., Tiny Shakespeare or a small collection of clean essays/code — CPU-friendly config: e.g., `n_embd=128`, `n_head=4`, `n_layer=4`, `block_size=128`).
- Print initial random loss (verify it starts near $\ln(\text{vocab\_size})$!) and watch train/val loss drop over iterations.
- Save sample generations at step 0, midpoint, and final step into `samples.txt` so you can visually see the model learn syntax and structure!

---

## Strict Constraints
- Do **not** use `nn.MultiheadAttention`, `nn.TransformerDecoderLayer`, or `transformers.GPT2LMHeadModel` — write `CausalSelfAttention` yourself using basic tensor ops (`@`, `masked_fill`, `softmax`, `nn.Linear`, `nn.LayerNorm`).
- Include a **causality leakage unit test** that mutates token `t + 1` in the input and proves the output logits at positions `0 .. t` change by **strictly `0.0`** (within float tolerance `1e-6`).

---

## Suggested Folder Layout
```text
labs/05-mini-gpt/
├── README.md
├── notes.md
├── requirements.txt
├── bpe.py
├── gpt.py
├── train_gpt.py
├── samples.txt
└── tests/
    ├── test_bpe.py
    └── test_gpt.py
```

---

## Acceptance Checklist
- [ ] `test_bpe.py` passes lossless round-trip encoding/decoding and verifies compression ratio > 1.0 on held-out text.
- [ ] `test_gpt.py` passes the **causality leakage test** (future token mutation does NOT affect earlier logits) and verifies output shapes `(B, T, vocab_size)`.
- [ ] Training loss starts near $\ln(V)$ and decreases steadily; `samples.txt` shows clear progression from gibberish to coherent character/subword patterns.
- [ ] `notes.md` explains every shape transition in `CausalSelfAttention` in your own words.

## 2-Minute Verbal Defense Gate (Answer Out Loud Before Moving On)
1. Why do we divide $QK^T$ by $\sqrt{d_k}$ before softmax? What happens to gradients if we skip that scaling?
2. Why must we apply the causal mask (`-inf`) **before** softmax instead of multiplying by `0` after softmax?
3. Why do residual connections (`x = x + sublayer(x)`) and LayerNorm make deep Transformers trainable?
4. Why do LLMs struggle to count the number of `'r'`s in `"strawberry"` or reverse strings — how does your BPE lab explain this?
