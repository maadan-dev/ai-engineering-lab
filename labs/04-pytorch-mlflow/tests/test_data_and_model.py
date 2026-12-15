"""Offline test suite for Lab 04: PyTorch Training Loop & MLflow Experiment Lab.

Run from the repo root:
    pytest labs/04-pytorch-mlflow

Pure-Python tests (leakage, stratification, macro-F1, error analysis) run everywhere;
PyTorch tensor & gradient tests auto-run when `torch` is installed in your `.venv`.
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

import pytest

LAB_DIR = Path(__file__).resolve().parent.parent
if str(LAB_DIR) not in sys.path:
    sys.path.insert(0, str(LAB_DIR))

from data import build_vocab, pad_collate, stratified_split
from error_analysis import top_confident_errors
from train import evaluate_epoch, macro_f1, train_one_epoch


# ---------------------------------------------------------------------------
# 1. Zero-leakage stratified split & vocabulary
# ---------------------------------------------------------------------------
def test_stratified_split_zero_leakage_and_class_balance():
    # 100 samples: 40 of class 0, 30 of class 1, 20 of class 2, 10 of class 3
    labels = [0] * 40 + [1] * 30 + [2] * 20 + [3] * 10
    split = stratified_split(labels, train_ratio=0.70, val_ratio=0.15, seed=42)

    s_train, s_val, s_test = set(split.train_indices), set(split.val_indices), set(split.test_indices)
    # Disjointness (zero data leakage)
    assert s_train.isdisjoint(s_val)
    assert s_train.isdisjoint(s_test)
    assert s_val.isdisjoint(s_test)
    # Full coverage of all 100 indices
    assert (s_train | s_val | s_test) == set(range(100))

    # Every class must appear in train, val, and test
    for subset in (split.train_indices, split.val_indices, split.test_indices):
        present_classes = {labels[i] for i in subset}
        assert present_classes == {0, 1, 2, 3}

    # Determinism check
    split_again = stratified_split(labels, train_ratio=0.70, val_ratio=0.15, seed=42)
    assert split == split_again


def test_build_vocab_special_tokens_and_min_freq():
    vocab = build_vocab(["ai engineer builds rag", "ai builds models"], min_freq=2)
    assert vocab["<pad>"] == 0
    assert vocab["<unk>"] == 1
    assert "ai" in vocab and "builds" in vocab
    assert "rag" not in vocab  # frequency 1 < min_freq 2


# ---------------------------------------------------------------------------
# 2. Macro-F1 & High-Confidence Error Analysis
# ---------------------------------------------------------------------------
def test_macro_f1_imbalanced_classes_exact():
    # Class 0: 3/3 perfect (F1=1.0)
    # Class 1: 0/2 predicted (TP=0, FN=2 -> F1=0.0)
    # Raw accuracy is 3/5 = 0.60, but Macro-F1 must expose the collapse -> 0.50
    y_true = [0, 0, 0, 1, 1]
    y_pred = [0, 0, 0, 0, 0]
    # For class 0: TP=3, FP=2, FN=0 -> P=3/5, R=1 -> F1 = 2*(3/5)/(8/5) = 0.75
    # For class 1: TP=0 -> F1 = 0.0
    # Macro-F1 = (0.75 + 0.0) / 2 = 0.375
    assert math.isclose(macro_f1(y_true, y_pred, num_classes=2), 0.375, rel_tol=1e-6)


def test_top_confident_errors_sorts_only_mistakes():
    texts = ["ok", "wrong low", "wrong high", "wrong mid"]
    y_true = [0, 1, 2, 0]
    y_pred = [0, 0, 1, 2]
    confs = [0.99, 0.55, 0.94, 0.81]
    errs = top_confident_errors(texts, y_true, y_pred, confs, top_n=2)
    assert len(errs) == 2
    assert [e.index for e in errs] == [2, 3]
    assert errs[0].confidence == pytest.approx(0.94)


# ---------------------------------------------------------------------------
# 3. PyTorch Collate, Forward Shapes & 1-Step Weight Update
# ---------------------------------------------------------------------------
def test_pad_collate_shapes_and_mask():
    torch = pytest.importorskip("torch")
    batch = [([2, 3, 4], 1), ([5], 0)]
    input_ids, mask, labels = pad_collate(batch, pad_id=0)
    assert input_ids.shape == (2, 3)
    assert mask.shape == (2, 3)
    assert labels.shape == (2,)
    assert input_ids[1].tolist() == [5, 0, 0]
    assert mask[1].tolist() == [1, 0, 0]
    assert labels.dtype == torch.long


def test_model_forward_and_one_training_step_updates_weights():
    torch = pytest.importorskip("torch")
    from model import TextClassifier

    torch.manual_seed(0)
    model = TextClassifier(vocab_size=32, embed_dim=16, num_classes=4, dropout=0.1)
    input_ids = torch.tensor([[2, 3, 4, 0], [5, 6, 0, 0]], dtype=torch.long)
    mask = torch.tensor([[1, 1, 1, 0], [1, 1, 0, 0]], dtype=torch.long)
    labels = torch.tensor([1, 3], dtype=torch.long)

    logits = model(input_ids, mask)
    assert logits.shape == (2, 4)

    before = [p.detach().clone() for p in model.parameters() if p.requires_grad]
    optimizer = torch.optim.AdamW(model.parameters(), lr=1e-2)
    criterion = torch.nn.CrossEntropyLoss()
    fake_loader = [(input_ids, mask, labels)]

    loss = train_one_epoch(model, fake_loader, optimizer, criterion)
    assert math.isfinite(loss) and loss > 0.0

    after = [p.detach() for p in model.parameters() if p.requires_grad]
    changed = any(not torch.equal(b, a) for b, a in zip(before, after))
    assert changed, "At least one trainable parameter must change after train_one_epoch!"

    metrics = evaluate_epoch(model, fake_loader, criterion, num_classes=4)
    assert set(metrics.keys()) >= {"loss", "macro_f1", "accuracy"}
