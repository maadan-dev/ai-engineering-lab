"""Offline test suite for Lab 05 Part A: Byte-Pair Encoding (BPE) Tokenizer.

Run from the repo root:
    pytest labs/05-mini-gpt/tests/test_bpe.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

LAB_DIR = Path(__file__).resolve().parent.parent
if str(LAB_DIR) not in sys.path:
    sys.path.insert(0, str(LAB_DIR))

from bpe import BasicBPETokenizer


def test_bpe_rejects_vocab_below_256():
    tok = BasicBPETokenizer()
    with pytest.raises(ValueError):
        tok.train("hello world", vocab_size=200)


def test_bpe_learns_most_frequent_pair_first():
    tok = BasicBPETokenizer()
    # 'aa' appears most frequently in "aaabdaaabac"
    tok.train("aaabdaaabac", vocab_size=259)
    assert len(tok.merges) == 3
    first_pair = next(iter(tok.merges.keys()))
    assert first_pair == (ord("a"), ord("a"))
    assert tok.merges[first_pair] == 256


def test_bpe_lossless_roundtrip_and_compression_on_held_out_text():
    corpus = (
        "attention is all you need. attention computes queries keys and values. "
        "transformers learn token embeddings and causal self-attention weights. "
    ) * 15
    tok = BasicBPETokenizer()
    tok.train(corpus, vocab_size=300)

    # Unseen test strings with punctuation, numbers, newlines, and emojis
    held_out_samples = [
        "attention weights and token embeddings in transformers!",
        "Numbers 12345 + symbols @#$% & emojis 🚀🔥✅",
        "Unseen UTF-8: café, naïve, ₦7,000, 日本語",
        "",
    ]
    for text in held_out_samples:
        ids = tok.encode(text)
        assert tok.decode(ids) == text

    # On in-domain held-out text, learned merges must compress raw UTF-8 bytes
    in_domain = "transformers use causal self-attention and token embeddings."
    raw_len = len(in_domain.encode("utf-8"))
    encoded_len = len(tok.encode(in_domain))
    assert encoded_len < raw_len, f"Expected compression (< {raw_len} tokens), got {encoded_len}"
