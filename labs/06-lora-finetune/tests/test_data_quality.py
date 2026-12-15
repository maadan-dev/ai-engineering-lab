"""Offline data-quality, contract & LoRA math tests for Lab 06.

Run from the repo root:
    pytest labs/06-lora-finetune
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import pytest

LAB_DIR = Path(__file__).resolve().parent.parent
if str(LAB_DIR) not in sys.path:
    sys.path.insert(0, str(LAB_DIR))

from eval_benchmark import compute_benchmark_metrics, find_train_eval_leakage
from schemas import (
    TicketRoutingResponse,
    lora_trainable_param_count,
    parse_and_validate_json,
)


def test_lora_trainable_param_count_exact_formula():
    # W in R^{4096 x 4096}, rank r=8 -> A=(8,4096) + B=(4096,8) = 65,536 per matrix
    single = lora_trainable_param_count(in_features=4096, out_features=4096, rank=8, num_adapted_matrices=1)
    assert single == 65_536

    # 4 attention projections across 32 layers = 128 adapted matrices
    total = lora_trainable_param_count(4096, 4096, rank=8, num_adapted_matrices=128)
    assert total == 65_536 * 128
    # Confirm >200x parameter reduction vs full fine-tuning (4096*4096 = 16,777,216)
    assert (4096 * 4096) / single == 256.0

    with pytest.raises(ValueError):
        lora_trainable_param_count(4096, 4096, rank=0)


def test_parse_and_validate_json_handles_fences_and_invalid_payloads():
    valid_fenced = (
        "```json\n"
        '{"department": "billing", "priority": "high", '
        '"requires_escalation": true, "summary": "Double charge on card"}\n'
        "```"
    )
    parsed = parse_and_validate_json(valid_fenced)
    assert parsed is not None
    assert parsed.department == "billing"
    assert parsed.requires_escalation is True

    # Invalid enum value must return None rather than crashing
    bad_enum = '{"department": "aliens", "priority": "high", "requires_escalation": false, "summary": "Oops"}'
    assert parse_and_validate_json(bad_enum) is None
    assert parse_and_validate_json("not json at all") is None


def test_find_train_eval_leakage_catches_whitespace_and_case_duplicates():
    train = ["My card was charged twice!", "Cannot reset password."]
    eval_clean = ["App crashes on Android login."]
    eval_leaked = ["  my   CARD was charged twice!  ", "App crashes on Android login."]

    assert find_train_eval_leakage(train, eval_clean) == set()
    leaks = find_train_eval_leakage(train, eval_leaked)
    assert leaks == {"my card was charged twice!"}


def test_compute_benchmark_metrics_grades_schema_and_fields():
    gold = [
        TicketRoutingResponse(department="billing", priority="high", requires_escalation=True, summary="Double charge"),
        TicketRoutingResponse(department="security", priority="high", requires_escalation=True, summary="Account hacked"),
    ]
    raw_outputs = [
        json.dumps({"department": "billing", "priority": "high", "requires_escalation": True, "summary": "Charged twice"}),
        "Sorry, I cannot output JSON right now.",
    ]
    metrics = compute_benchmark_metrics(raw_outputs, gold)
    assert math.isclose(metrics["valid_schema_rate"], 0.5)
    assert math.isclose(metrics["department_accuracy"], 0.5)
    assert math.isclose(metrics["priority_accuracy"], 0.5)
    assert math.isclose(metrics["exact_match_rate"], 0.5)


def test_real_dataset_files_have_zero_leakage_when_present():
    """Once you create dataset/train.jsonl and dataset/eval.jsonl, this enforces zero leakage."""
    train_path = LAB_DIR / "dataset" / "train.jsonl"
    eval_path = LAB_DIR / "dataset" / "eval.jsonl"
    if not (train_path.exists() and eval_path.exists()):
        pytest.skip("dataset/train.jsonl and dataset/eval.jsonl not created yet.")

    train_texts = [json.loads(line)["text"] for line in train_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    eval_texts = [json.loads(line)["text"] for line in eval_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    assert len(train_texts) > 0 and len(eval_texts) > 0
    assert find_train_eval_leakage(train_texts, eval_texts) == set()
