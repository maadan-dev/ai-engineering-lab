"""Lab 02 — Pure-Python ReAct / Tool-Calling Agent Loop (No Frameworks)."""

from dataclasses import dataclass, field
from typing import Any, Protocol
from tools import ToolSpec


class LLMResponse(Protocol):
    """Expected shape returned by `llm_client(messages, tool_schemas)`.

    A simple dict works cleanly for both live API wrappers and offline mocks:
        Final answer: {"type": "final", "content": "..."}
        Tool call:    {"type": "tool_call", "tool_name": "...", "arguments": {...}, "thought": "..."}
    """


@dataclass
class AgentResult:
    status: str  # "completed" | "max_steps_exceeded" | "error"
    answer: str | None
    steps: list[dict[str, Any]] = field(default_factory=list)
    total_steps: int = 0


def run_agent(
    question: str,
    llm_client: Any,
    tools: dict[str, ToolSpec],
    max_steps: int = 6,
) -> AgentResult:
    """Execute a bounded Thought -> Action -> Observation loop.

    Requirements:
        - Maintain explicit `messages` history passed to `llm_client(messages, tool_schemas)`.
        - On `{"type": "final", "content": ...}`: return AgentResult(status="completed", ...).
        - On `{"type": "tool_call", "tool_name": ..., "arguments": ...}`:
            * If `tool_name` is NOT in `tools`, append a structured error observation
              (do NOT crash!) so the LLM can recover on the next step.
            * Validate arguments via `tools[tool_name].run(arguments)` and append the
              structured result/error observation to `messages`.
            * Record each step (step number, tool_name, arguments, observation, duration_ms).
        - If loop finishes `max_steps` without a final answer, return
          AgentResult(status="max_steps_exceeded", answer=None, ...).
    """
    raise NotImplementedError("Implement run_agent in agent.py")
