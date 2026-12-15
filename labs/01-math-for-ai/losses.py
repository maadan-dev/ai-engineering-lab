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
    logits = np.asarray(logits, dtype=float)
    targets = np.asarray(target)

    if logits.ndim == 1:
        if targets.ndim != 0:
            raise ValueError("1D logits need a single int target")
        logits = logits[np.newaxis, :]   # (V,) -> (1, V)
        targets = targets[np.newaxis]    # () -> (1,)
    elif logits.ndim == 2:
        if targets.ndim != 1 or targets.shape[0] != logits.shape[0]:
            raise ValueError("targets must have shape (B,)")
    else:
        raise ValueError("logits must be 1D or 2D")

    if not np.issubdtype(targets.dtype, np.integer):
        raise ValueError("targets must be integers")
    if np.any(targets < 0) or np.any(targets >= logits.shape[1]):
        raise ValueError("target index out of range")

    m = np.max(logits, axis=1, keepdims=True)
    shifted = logits - m
    rows = np.arange(len(targets))
    log_sum = np.log(np.sum(np.exp(shifted), axis=1))
    log_p_correct = shifted[rows, targets] - log_sum

    return float(-np.mean(log_p_correct))


