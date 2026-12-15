"""Part B: Numerically Stable Softmax & Temperature Scaling."""

import numpy as np


def softmax(
    logits: np.ndarray,
    temperature: float = 1.0,
    axis: int = -1,
) -> np.ndarray:
    """Compute numerically stable softmax with temperature scaling.

    Args:
        logits: 1D array of shape (V,) or 2D batched array of shape (B, V).
        temperature: Positive float scaling factor (default 1.0).
            - Lower temperature (< 1.0) sharpens the distribution.
            - Higher temperature (> 1.0) flattens the distribution.
        axis: Axis along which probabilities sum to 1.0 (default -1).

    Returns:
        Float array of the same shape as `logits`, with probabilities summing
        to 1.0 along `axis`.

    Requirements:
        - Raise ValueError if temperature <= 0.
        - Subtract the max along `axis` (with keepdims=True) BEFORE calling
          np.exp so large logits like [1000.0, 1001.0, 999.0] never overflow.
        - Fully vectorized (no Python loops).
    """
    if not (temperature > 0):
        raise ValueError("Temperature must be > 0")
    
    logits = np.asarray(logits)
    scaled = logits / temperature

    shifted = scaled - np.max(scaled, axis=axis, keepdims=True)
    exps = np.exp(shifted)

    return exps / np.sum(exps, axis=axis, keepdims=True)
