"""Lab 04 — Part 2: PyTorch Text Classifier (`nn.Module`).

Rule: Starter stub only — NO solution code included.
"""

from __future__ import annotations

import torch
import torch.nn as nn


class TextClassifier(nn.Module):
    """Simple, inspectable PyTorch text classifier (Embedding + Masked Mean Pool + Dropout + Linear).

    Args:
        vocab_size: Number of tokens in the training vocabulary (including ``<pad>`` and ``<unk>``).
        embed_dim: Embedding vector dimension.
        num_classes: Number of output classes.
        dropout: Dropout probability applied before the classification head.
        pad_id: Padding token ID (default ``0``).
    """

    def __init__(
        self,
        vocab_size: int,
        embed_dim: int = 64,
        num_classes: int = 4,
        dropout: float = 0.2,
        pad_id: int = 0,
    ) -> None:
        super().__init__()
        raise NotImplementedError("TODO(Lab 04): Initialize layers in TextClassifier.__init__")

    def forward(
        self,
        input_ids: torch.Tensor,
        attention_mask: torch.Tensor | None = None,
    ) -> torch.Tensor:
        """Compute raw class logits of shape ``(B, num_classes)``.

        Hint:
        - Do NOT apply softmax here! ``nn.CrossEntropyLoss`` expects raw logits.
        - If ``attention_mask`` is supplied (shape ``(B, T)``), average only over
          non-padding positions so padding tokens don't dilute short sentences.
        """
        raise NotImplementedError("TODO(Lab 04): Implement TextClassifier.forward")
