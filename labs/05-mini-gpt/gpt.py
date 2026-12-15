"""Lab 05 — Part B: Decoder-Only Mini GPT Transformer From Scratch.

Rule: Starter stub only — NO solution code included.
Forbidden: nn.MultiheadAttention, nn.TransformerDecoderLayer, GPT2LMHeadModel.
Annotate tensor shapes (B, T, C, nh, hs) on every major operation as you build!
"""

from __future__ import annotations

from dataclasses import dataclass

import torch
import torch.nn as nn


@dataclass
class GPTConfig:
    vocab_size: int = 256
    block_size: int = 64
    n_layer: int = 2
    n_head: int = 4
    n_embd: int = 64
    dropout: float = 0.0


class CausalSelfAttention(nn.Module):
    """Multi-head causal self-attention written from scratch with basic tensor ops.

    Must:
    - Assert ``config.n_embd % config.n_head == 0`` (head size ``hs = C // nh``).
    - Project ``x`` (B, T, C) into Q, K, V of shape (B, nh, T, hs).
    - Compute scaled dot-product attention ``(Q @ K.transpose(-2, -1)) * (hs ** -0.5)``.
    - Apply a lower-triangular causal mask (registered buffer ``tril``) filling
      future positions with ``-inf`` BEFORE softmax.
    - Apply softmax, dropout, weight V, reassemble heads to (B, T, C), and project out.
    """

    def __init__(self, config: GPTConfig) -> None:
        super().__init__()
        raise NotImplementedError("TODO(Lab 05): Implement CausalSelfAttention.__init__")

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        raise NotImplementedError("TODO(Lab 05): Implement CausalSelfAttention.forward")


class Block(nn.Module):
    """Pre-LayerNorm Transformer block: residual attention + residual 4x-GELU MLP."""

    def __init__(self, config: GPTConfig) -> None:
        super().__init__()
        raise NotImplementedError("TODO(Lab 05): Implement Block.__init__")

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        raise NotImplementedError("TODO(Lab 05): Implement Block.forward")


class MiniGPT(nn.Module):
    """Decoder-only autoregressive GPT language model."""

    def __init__(self, config: GPTConfig) -> None:
        super().__init__()
        self.config = config
        raise NotImplementedError("TODO(Lab 05): Implement MiniGPT.__init__")

    def forward(
        self,
        idx: torch.Tensor,
        targets: torch.Tensor | None = None,
    ) -> tuple[torch.Tensor, torch.Tensor | None]:
        """Forward pass.

        Args:
            idx: Token IDs of shape ``(B, T)`` with ``T <= config.block_size``.
            targets: Optional next-token IDs of shape ``(B, T)``.

        Returns:
            ``(logits, loss)`` where ``logits`` has shape ``(B, T, vocab_size)``
            and ``loss`` is scalar cross-entropy loss (or ``None`` if ``targets is None``).
        """
        raise NotImplementedError("TODO(Lab 05): Implement MiniGPT.forward")

    @torch.no_grad()
    def generate(
        self,
        idx: torch.Tensor,
        max_new_tokens: int,
        temperature: float = 1.0,
        top_k: int | None = None,
    ) -> torch.Tensor:
        """Autoregressively sample ``max_new_tokens`` tokens and append to ``idx``.

        Must crop context to the last ``self.config.block_size`` tokens at each step,
        apply temperature scaling and optional top-k filtering, sample from softmax,
        and return tensor of shape ``(B, T + max_new_tokens)``.
        """
        raise NotImplementedError("TODO(Lab 05): Implement MiniGPT.generate")
