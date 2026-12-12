"""Part C: Numerically Stable Cross-Entropy Loss (Log-Sum-Exp)."""

import numpy as np


def cross_entropy_loss(
    logits: np.ndarray,
    target: int | np.ndarray,
) -> float:
    """Compute numerically stable cross-entropy loss from raw logits.

    Args:
        logits: Either:
            - 1D array of shape (V,) for a single example, OR
            - 2D array of shape (B, V) for a batch of B examples.
        target: Either:
            - int class index (0 <= target < V) when logits is 1D, OR
            - 1D integer array of shape (B,) when logits is 2D.

    Returns:
        Scalar Python float representing the cross-entropy loss (mean over
        the batch when 2D).

    Requirements:
        - Compute via the log-sum-exp trick:
              log_softmax(z)_i = (z_i - m) - log(sum(exp(z - m)))
          where m = max(z), so extreme logits like [1000.0, -1000.0] with
          wrong target 1 return ~2000.0 instead of inf or NaN.
        - Raise ValueError on mismatched shapes or out-of-range target indices.
    """
    raise NotImplementedError("Implement cross_entropy_loss in losses.py")
