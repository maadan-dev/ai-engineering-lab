"""Lab 05 — Part A: Byte-Pair Encoding (BPE) Tokenizer From Scratch.

Rule: Starter stub only — NO solution code included.
Operates on raw UTF-8 bytes (0..255) so ANY text (including emojis, code,
punctuation, and unseen words) encodes and decodes losslessly without <unk>.
"""

from __future__ import annotations


class BasicBPETokenizer:
    """Minimal byte-level BPE tokenizer."""

    def __init__(self) -> None:
        # Maps merged pair (id_a, id_b) -> new_token_id (>= 256)
        self.merges: dict[tuple[int, int], int] = {}
        # Maps token_id -> raw UTF-8 bytes sequence
        self.vocab: dict[int, bytes] = {i: bytes([i]) for i in range(256)}

    def train(self, text: str, vocab_size: int) -> None:
        """Learn ``vocab_size - 256`` BPE merge rules from ``text``.

        Requirements:
        - Raise ``ValueError`` if ``vocab_size < 256``.
        - Convert ``text`` to raw UTF-8 byte IDs (``list(text.encode("utf-8"))``).
        - Repeatedly count adjacent pairs, find the most frequent pair, mint the
          next integer token ID (``256, 257, ...``), replace all non-overlapping
          occurrences left-to-right, and record the merge in ``self.merges`` and
          ``self.vocab`` until ``vocab_size`` is reached or no pairs remain.
        """
        raise NotImplementedError("TODO(Lab 05): Implement BasicBPETokenizer.train in bpe.py")

    def encode(self, text: str) -> list[int]:
        """Encode ``text`` into BPE token IDs using learned merges in training order.

        Requirements:
        - Start from raw UTF-8 byte IDs ``list(text.encode("utf-8"))``.
        - Repeatedly apply the earliest-learned (lowest new_token_id) merge pair
          that currently appears in the token list until no learned pair matches.
        """
        raise NotImplementedError("TODO(Lab 05): Implement BasicBPETokenizer.encode in bpe.py")

    def decode(self, ids: list[int]) -> str:
        """Decode a sequence of BPE token IDs back into a UTF-8 string.

        Requirements:
        - Concatenate ``self.vocab[i]`` for each ID in ``ids`` and decode with
          ``errors="replace"``.
        """
        raise NotImplementedError("TODO(Lab 05): Implement BasicBPETokenizer.decode in bpe.py")
