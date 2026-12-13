"""Part A: Vectorized Cosine Similarity & Top-K Retrieval (No Python loops over N)."""

import numpy as np


def cosine_similarity_matrix(corpus: np.ndarray, query: np.ndarray) -> np.ndarray:
    """Compute cosine similarity between every row in `corpus` and `query`.

    Args:
        corpus: 2D array of shape (N, D), where N is the number of vectors
            and D is the embedding dimension.
        query: 1D array of shape (D,).

    Returns:
        1D float array of shape (N,) with cosine similarities in [-1.0, 1.0].

    Requirements:
        - Must be fully vectorized using NumPy (no Python for-loop over N).
        - Validate shapes: raise ValueError if corpus is not 2D, query is not 1D,
          or corpus.shape[1] != query.shape[0].
        - Handle zero-norm vectors safely: if a corpus row has norm 0 OR query
          has norm 0, its similarity must be 0.0 (never NaN or inf).
    """
    corpus = np.asarray(corpus)
    query = np.asarray(query)

    if corpus.ndim != 2 or query.ndim != 1 or corpus.shape[1] != query.shape[0]:
        raise ValueError("Invalid input")

    dot_product = corpus @ query
    denom = (np.linalg.norm(corpus, axis=1)) * (np.linalg.norm(query))
    out = np.zeros_like(dot_product, dtype=float)

    return np.divide(dot_product, denom, out=out, where=denom > 0)

    


def top_k_indices(scores: np.ndarray, k: int) -> np.ndarray:
    """Return the indices of the highest `k` scores in descending order.

    Args:
        scores: 1D array of similarity scores of shape (N,).
        k: Number of top indices to return (1 <= k <= N).

    Returns:
        1D integer array of shape (k,) containing indices sorted from highest
        score to lowest score.

    Requirements:
        - Raise ValueError if scores is not 1D.
        - Raise ValueError if k <= 0 or k > len(scores).
    """
    if scores.ndim != 1 or k <= 0 or k > len(scores):
        raise ValueError

    return np.argsort(scores)[::-1][:k]


    

