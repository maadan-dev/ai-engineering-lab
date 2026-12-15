"""Offline test suite for Lab 05 Part B: Causal Self-Attention & Mini GPT.

Run from the repo root:
    pytest labs/05-mini-gpt/tests/test_gpt.py

Includes the critical causality leakage test: mutating future token `t + 1`
MUST change logits at positions `0 .. t` by strictly < 1e-6!
"""

from __future__ import annotations

import ast
import math
import sys
from pathlib import Path

import pytest

LAB_DIR = Path(__file__).resolve().parent.parent
if str(LAB_DIR) not in sys.path:
    sys.path.insert(0, str(LAB_DIR))


def test_gpt_forbids_blackbox_attention_wrappers():
    """Enforce README rule: write CausalSelfAttention yourself (no nn.MultiheadAttention)."""
    source = (LAB_DIR / "gpt.py").read_text(encoding="utf-8")
    tree = ast.parse(source)
    forbidden = {"MultiheadAttention", "TransformerDecoderLayer", "GPT2LMHeadModel"}
    used_names: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Name):
            used_names.add(node.id)
        elif isinstance(node, ast.Attribute):
            used_names.add(node.attr)
    found = forbidden & used_names
    assert not found, f"Forbidden black-box wrapper(s) detected in gpt.py: {found}"


def test_gpt_forward_shapes_and_initial_loss_near_ln_vocab():
    torch = pytest.importorskip("torch")
    from gpt import GPTConfig, MiniGPT

    torch.manual_seed(42)
    cfg = GPTConfig(vocab_size=64, block_size=16, n_layer=2, n_head=4, n_embd=32, dropout=0.0)
    model = MiniGPT(cfg)
    model.eval()

    idx = torch.randint(0, cfg.vocab_size, (2, 10))
    targets = torch.randint(0, cfg.vocab_size, (2, 10))
    logits, loss = model(idx, targets)

    assert logits.shape == (2, 10, cfg.vocab_size)
    assert loss is not None and torch.isfinite(loss)
    # Untrained model should start roughly near ln(vocab_size) = ln(64) ≈ 4.16
    expected_ln_v = math.log(cfg.vocab_size)
    assert abs(loss.item() - expected_ln_v) < 1.5, (
        f"Initial loss {loss.item():.3f} is suspiciously far from ln(V)={expected_ln_v:.3f}"
    )


def test_gpt_causality_no_future_token_leakage():
    """CRITICAL TEST: Mutating token at position t+1 must NOT alter logits at positions 0..t."""
    torch = pytest.importorskip("torch")
    from gpt import GPTConfig, MiniGPT

    torch.manual_seed(7)
    cfg = GPTConfig(vocab_size=50, block_size=16, n_layer=2, n_head=4, n_embd=32, dropout=0.0)
    model = MiniGPT(cfg)
    model.eval()

    x_orig = torch.tensor([[1, 5, 9, 12, 3, 8, 2, 19]], dtype=torch.long)
    x_mut = x_orig.clone()
    # Mutate token at index 5 (so positions 0..4 MUST remain completely unaffected!)
    x_mut[0, 5] = (x_mut[0, 5] + 7) % cfg.vocab_size

    with torch.no_grad():
        logits_orig, _ = model(x_orig)
        logits_mut, _ = model(x_mut)

    prefix_diff = (logits_orig[:, :5, :] - logits_mut[:, :5, :]).abs().max().item()
    assert prefix_diff < 1e-6, (
        f"CAUSAL MASK LEAKAGE! Mutating token 5 changed prefix logits by {prefix_diff:.6e}"
    )
    # Meanwhile position >= 5 should actually change
    future_diff = (logits_orig[:, 5:, :] - logits_mut[:, 5:, :]).abs().max().item()
    assert future_diff > 1e-5, "Model output did not respond to input token change at all!"


def test_gpt_generate_appends_tokens_and_crops_long_context():
    torch = pytest.importorskip("torch")
    from gpt import GPTConfig, MiniGPT

    torch.manual_seed(0)
    cfg = GPTConfig(vocab_size=32, block_size=8, n_layer=1, n_head=2, n_embd=16, dropout=0.0)
    model = MiniGPT(cfg)
    model.eval()

    # Start with 6 tokens and generate 6 more (crosses block_size=8 to test context cropping!)
    prompt = torch.tensor([[1, 2, 3, 4, 5, 6]], dtype=torch.long)
    out = model.generate(prompt, max_new_tokens=6, temperature=0.8, top_k=5)
    assert out.shape == (1, 12)
    assert torch.equal(out[:, :6], prompt)
    assert out.min().item() >= 0 and out.max().item() < cfg.vocab_size
