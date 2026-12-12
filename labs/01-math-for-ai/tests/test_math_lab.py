"""Automated test suite for Lab 01: Math for AI.

Run one bite at a time as you build:
    pytest labs/01-math-for-ai -k PartA
    pytest labs/01-math-for-ai -k PartB
    pytest labs/01-math-for-ai -k PartC
    pytest labs/01-math-for-ai -k PartD

Or run everything:
    pytest labs/01-math-for-ai -v
"""

import ast
import inspect
import math
import sys
from pathlib import Path

import numpy as np
import pytest

LAB_DIR = Path(__file__).resolve().parent.parent
if str(LAB_DIR) not in sys.path:
    sys.path.insert(0, str(LAB_DIR))

from activations import softmax
from autograd import Value
from losses import cross_entropy_loss
from similarity import cosine_similarity_matrix, top_k_indices


def _has_python_loop(func) -> bool:
    """Detect explicit for/while loops in a function's AST (vectorization check)."""
    tree = ast.parse(inspect.getsource(func))
    return any(isinstance(node, (ast.For, ast.While)) for node in ast.walk(tree))


# =============================================================================
# PART A — Vectorized Cosine Similarity & Top-K
# =============================================================================
class TestPartACosineSimilarity:
    def test_exact_angles_and_shape(self):
        corpus = np.array(
            [
                [1.0, 0.0, 0.0],   # identical direction -> 1.0
                [0.0, 1.0, 0.0],   # orthogonal -> 0.0
                [-1.0, 0.0, 0.0],  # opposite direction -> -1.0
                [3.0, 4.0, 0.0],   # 3/5 = 0.6
            ],
            dtype=np.float64,
        )
        query = np.array([1.0, 0.0, 0.0], dtype=np.float64)

        scores = cosine_similarity_matrix(corpus, query)
        assert scores.shape == (4,)
        assert np.allclose(scores, [1.0, 0.0, -1.0, 0.6], atol=1e-6)

    def test_scale_invariance_realistic_dims(self):
        rng = np.random.default_rng(42)
        corpus = rng.normal(size=(48, 384))
        query = rng.normal(size=(384,))

        s1 = cosine_similarity_matrix(corpus, query)
        s2 = cosine_similarity_matrix(corpus * 7.5, query * 0.2)
        assert s1.shape == (48,)
        assert np.allclose(s1, s2, atol=1e-6)

    def test_zero_vector_safety(self):
        corpus = np.array(
            [
                [1.0, 0.0],
                [0.0, 0.0],  # zero corpus row
                [0.0, 2.0],
            ],
            dtype=np.float64,
        )
        query = np.array([1.0, 0.0], dtype=np.float64)
        scores = cosine_similarity_matrix(corpus, query)
        assert not np.any(np.isnan(scores))
        assert not np.any(np.isinf(scores))
        assert np.allclose(scores, [1.0, 0.0, 0.0], atol=1e-6)

        zero_query = np.array([0.0, 0.0], dtype=np.float64)
        scores_zero_q = cosine_similarity_matrix(corpus, zero_query)
        assert not np.any(np.isnan(scores_zero_q))
        assert np.allclose(scores_zero_q, [0.0, 0.0, 0.0], atol=1e-6)

    def test_invalid_shapes_raise_value_error(self):
        with pytest.raises(ValueError):
            cosine_similarity_matrix(np.array([1.0, 2.0]), np.array([1.0, 2.0]))
        with pytest.raises(ValueError):
            cosine_similarity_matrix(np.ones((3, 4)), np.ones((4, 1)))
        with pytest.raises(ValueError):
            cosine_similarity_matrix(np.ones((3, 4)), np.ones((5,)))

    def test_no_python_loop_in_cosine_similarity(self):
        assert not _has_python_loop(
            cosine_similarity_matrix
        ), "cosine_similarity_matrix must be vectorized with NumPy (no for/while loops)."

    def test_top_k_indices_order_and_validation(self):
        scores = np.array([0.15, 0.92, -0.4, 0.77, 0.55])
        idx = top_k_indices(scores, 3)
        assert idx.shape == (3,)
        assert list(idx) == [1, 3, 4]

        with pytest.raises(ValueError):
            top_k_indices(scores, 0)
        with pytest.raises(ValueError):
            top_k_indices(scores, -2)
        with pytest.raises(ValueError):
            top_k_indices(scores, 6)
        with pytest.raises(ValueError):
            top_k_indices(np.ones((2, 2)), 1)


# =============================================================================
# PART B — Numerically Stable Softmax & Temperature
# =============================================================================
class TestPartBSoftmax:
    def test_1d_probabilities_and_sum(self):
        logits = np.array([1.0, 2.0, 3.0])
        probs = softmax(logits)
        assert probs.shape == (3,)
        assert np.all(probs >= 0.0)
        assert math.isclose(float(np.sum(probs)), 1.0, rel_tol=1e-6)
        assert probs[2] > probs[1] > probs[0]

    def test_2d_batched_softmax(self):
        logits = np.array([[0.0, 0.0, 0.0, 0.0], [1.0, 3.0, 2.0, 0.0]])
        probs = softmax(logits, axis=-1)
        assert probs.shape == (2, 4)
        assert np.allclose(probs[0], [0.25, 0.25, 0.25, 0.25], atol=1e-6)
        assert np.allclose(np.sum(probs, axis=-1), [1.0, 1.0], atol=1e-6)

    def test_numerical_stability_large_logits(self):
        huge = np.array([1000.0, 1001.0, 999.0])
        shifted = np.array([0.0, 1.0, -1.0])
        p_huge = softmax(huge)
        p_shifted = softmax(shifted)
        assert not np.any(np.isnan(p_huge))
        assert not np.any(np.isinf(p_huge))
        assert np.allclose(p_huge, p_shifted, atol=1e-7)

    def test_temperature_effect_and_validation(self):
        logits = np.array([1.0, 2.0, 3.0])
        p_sharp = softmax(logits, temperature=0.2)
        p_base = softmax(logits, temperature=1.0)
        p_flat = softmax(logits, temperature=2.0)

        assert np.max(p_sharp) > np.max(p_base) > np.max(p_flat)

        with pytest.raises(ValueError):
            softmax(logits, temperature=0.0)
        with pytest.raises(ValueError):
            softmax(logits, temperature=-0.5)

    def test_no_python_loop_in_softmax(self):
        assert not _has_python_loop(
            softmax
        ), "softmax must be vectorized with NumPy (no for/while loops)."


# =============================================================================
# PART C — Numerically Stable Cross-Entropy Loss
# =============================================================================
class TestPartCCrossEntropy:
    def test_uniform_logits_equals_ln_v(self):
        logits = np.zeros(10, dtype=np.float64)
        loss = cross_entropy_loss(logits, target=3)
        assert isinstance(loss, float)
        assert math.isclose(loss, math.log(10), rel_tol=1e-6)

    def test_batched_cross_entropy(self):
        logits = np.array(
            [
                [0.0, 0.0, 0.0, 0.0],  # loss = ln(4)
                [10.0, -10.0, -10.0, -10.0],  # loss ~= 0.0
            ]
        )
        targets = np.array([2, 0])
        loss = cross_entropy_loss(logits, targets)
        expected = (math.log(4) + 0.0) / 2.0
        assert math.isclose(loss, expected, abs_tol=1e-5)

    def test_extreme_logits_numerical_stability(self):
        # Confidently wrong prediction: should be ~2000.0, NEVER inf or NaN!
        logits = np.array([1000.0, -1000.0])
        loss = cross_entropy_loss(logits, target=1)
        assert math.isfinite(loss)
        assert math.isclose(loss, 2000.0, rel_tol=1e-6)

    def test_better_prediction_has_lower_loss(self):
        good = cross_entropy_loss(np.array([0.1, 4.0, -1.0]), target=1)
        bad = cross_entropy_loss(np.array([4.0, 0.1, -1.0]), target=1)
        assert good < bad

    def test_invalid_targets_raise_value_error(self):
        with pytest.raises(ValueError):
            cross_entropy_loss(np.zeros(4), target=4)
        with pytest.raises(ValueError):
            cross_entropy_loss(np.zeros(4), target=-1)
        with pytest.raises(ValueError):
            cross_entropy_loss(np.zeros((2, 4)), target=np.array([0]))


# =============================================================================
# PART D — Scalar Autograd Engine
# =============================================================================
class TestPartDAutograd:
    def test_basic_arithmetic_and_reverse_ops(self):
        a = Value(2.0)
        b = Value(-3.0)
        c = (a + 1.0) * (2.0 - b) / Value(5.0) - (-a)
        # ((2+1)*(2 - (-3))/5) - (-2) = (3*5/5) + 2 = 5.0
        assert math.isclose(c.data, 5.0, rel_tol=1e-6)

    def test_gradient_accumulation_on_reused_variable(self):
        # y = x * x + x => dy/dx = 2x + 1; at x=3.0 => dy/dx = 7.0
        x = Value(3.0)
        y = x * x + x
        y.backward()
        assert math.isclose(y.data, 12.0, rel_tol=1e-6)
        assert math.isclose(x.grad, 7.0, rel_tol=1e-6)

    def test_neuron_gradients_against_finite_differences(self):
        def f_val(x1, x2, w1, w2, b):
            n = w1 * x1 + w2 * x2 + b
            o = n.tanh()
            # Combine multiple operations + variable reuse to thoroughly test DAG backprop
            return o + (x1 / w2) - (w1**2) + (w2 * 0.5)

        vals = [2.0, -1.5, -0.7, 1.3, 0.4]
        nodes = [Value(v) for v in vals]
        out = f_val(*nodes)
        out.backward()

        h = 1e-6
        for i in range(len(vals)):
            plus = vals.copy()
            minus = vals.copy()
            plus[i] += h
            minus[i] -= h
            num_grad = (
                f_val(*(Value(v) for v in plus)).data
                - f_val(*(Value(v) for v in minus)).data
            ) / (2.0 * h)
            assert math.isclose(
                nodes[i].grad, num_grad, abs_tol=1e-5
            ), f"Grad mismatch at arg {i}: got {nodes[i].grad}, expected {num_grad}"

    def test_tiny_sgd_convergence(self):
        # Fit y = w * x + b to [(1, 3), (2, 5)] -> true w=2, b=1
        w = Value(0.1)
        b = Value(0.0)
        data = [(1.0, 3.0), (2.0, 5.0)]

        losses = []
        for _ in range(150):
            loss = Value(0.0)
            for x, y in data:
                pred = w * x + b
                loss = loss + (pred - y) ** 2
            losses.append(loss.data)

            w.grad = 0.0
            b.grad = 0.0
            loss.backward()

            lr = 0.05
            w.data -= lr * w.grad
            b.data -= lr * b.grad

        assert losses[-1] < 1e-3
        assert math.isclose(w.data, 2.0, abs_tol=0.05)
        assert math.isclose(b.data, 1.0, abs_tol=0.05)
