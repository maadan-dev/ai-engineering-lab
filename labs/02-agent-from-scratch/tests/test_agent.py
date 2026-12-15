r"""Offline pytest suite for Lab 02: Pure-Python Tool-Calling Agent.

Run anytime with zero API keys needed:
    .\.venv\Scripts\pytest labs/02-agent-from-scratch -v
"""

import ast
import inspect
import json
import sys
from pathlib import Path

import pytest

LAB_DIR = Path(__file__).resolve().parent.parent
if str(LAB_DIR) not in sys.path:
    sys.path.insert(0, str(LAB_DIR))

from agent import AgentResult, run_agent
from tools import build_default_registry, convert_currency, safe_calculator, search_notes
from tracer import save_trace


class MockLLM:
    """Deterministic scripted LLM client for offline agent testing."""

    def __init__(self, responses: list[dict]):
        self.responses = list(responses)
        self.calls: list[list[dict]] = []

    def __call__(self, messages: list[dict], tool_schemas: list[dict]) -> dict:
        self.calls.append([dict(m) for m in messages])
        if not self.responses:
            return {"type": "final", "content": "Fallback final answer"}
        return self.responses.pop(0)


class TestLab02Tools:
    def test_safe_calculator_arithmetic_and_no_eval(self):
        src = inspect.getsource(safe_calculator)
        tree = ast.parse(src)
        called_names = {
            node.func.id
            for node in ast.walk(tree)
            if isinstance(node, ast.Call) and isinstance(node.func, ast.Name)
        }
        assert "eval" not in called_names and "exec" not in called_names

        res = safe_calculator("(25000 * 3) + 85000")
        assert res["value"] == pytest.approx(160000.0)

    def test_safe_calculator_rejects_code_injection(self):
        for evil in [
            "__import__('os').system('echo hacked')",
            "open('README.md').read()",
            "lambda x: x",
            "x + 1",
        ]:
            with pytest.raises(ValueError):
                safe_calculator(evil)

    def test_search_notes_finds_policy(self):
        res = search_notes("Lagos", notes_dir=LAB_DIR / "sample_notes")
        assert len(res["matches"]) >= 1
        assert any("travel_policy" in m["file"] for m in res["matches"])

    def test_convert_currency_and_validation(self):
        res = convert_currency(160000, "NGN", "USD")
        assert res["converted"] > 0
        with pytest.raises(ValueError):
            convert_currency(100, "ZZZ", "USD")

    def test_tool_spec_validates_bad_args_without_crashing(self):
        reg = build_default_registry(notes_dir=LAB_DIR / "sample_notes")
        assert set(reg.keys()) >= {"calculator", "search_notes", "convert_currency"}
        bad = reg["convert_currency"].run({"amount": -50, "from_currency": "NGN", "to_currency": "USD"})
        assert bad["ok"] is False
        assert "error" in bad


class TestLab02AgentLoop:
    def test_multi_step_tool_chain_completes(self):
        reg = build_default_registry(notes_dir=LAB_DIR / "sample_notes")
        llm = MockLLM(
            [
                {"type": "tool_call", "tool_name": "search_notes", "arguments": {"query": "meal allowance"}},
                {"type": "tool_call", "tool_name": "calculator", "arguments": {"expression": "25000 * 4"}},
                {"type": "final", "content": "4 days of domestic meal allowance is NGN 100,000."},
            ]
        )
        result = run_agent("What is 4 days of meal allowance?", llm, reg, max_steps=6)
        assert isinstance(result, AgentResult)
        assert result.status == "completed"
        assert "100,000" in (result.answer or "")
        assert result.total_steps == 3
        assert len(result.steps) == 2

    def test_hallucinated_tool_recovers_gracefully(self):
        reg = build_default_registry(notes_dir=LAB_DIR / "sample_notes")
        llm = MockLLM(
            [
                {"type": "tool_call", "tool_name": "nonexistent_magic_tool", "arguments": {}},
                {"type": "final", "content": "Recovered after unknown tool error."},
            ]
        )
        result = run_agent("Test unknown tool", llm, reg, max_steps=4)
        assert result.status == "completed"
        assert len(llm.calls) == 2

    def test_invalid_tool_args_recovers_gracefully(self):
        reg = build_default_registry(notes_dir=LAB_DIR / "sample_notes")
        llm = MockLLM(
            [
                {"type": "tool_call", "tool_name": "calculator", "arguments": {"expression": "__import__('os')"}},
                {"type": "tool_call", "tool_name": "calculator", "arguments": {"expression": "2 + 2"}},
                {"type": "final", "content": "The answer is 4."},
            ]
        )
        result = run_agent("Compute safely", llm, reg, max_steps=5)
        assert result.status == "completed"
        assert "4" in (result.answer or "")

    def test_infinite_loop_hits_max_steps(self):
        reg = build_default_registry(notes_dir=LAB_DIR / "sample_notes")
        loop_call = {"type": "tool_call", "tool_name": "calculator", "arguments": {"expression": "1 + 1"}}
        llm = MockLLM([loop_call] * 10)
        result = run_agent("Loop forever", llm, reg, max_steps=3)
        assert result.status == "max_steps_exceeded"
        assert result.total_steps == 3

    def test_trace_persistence(self, tmp_path: Path):
        out = save_trace({"question": "hi", "status": "completed", "steps": []}, tmp_path / "traces")
        assert out.exists()
        loaded = json.loads(out.read_text(encoding="utf-8"))
        assert loaded["status"] == "completed"
