"""Lab 02 — Pure-Python ReAct / Tool-Calling Agent Loop (No Frameworks)."""

import json
import time
from dataclasses import dataclass, field
from typing import Any, Protocol
from tools import ToolSpec

SYSTEM_PROMPT = (
    "You are a helpful AI assistant that solves problems step-by-step using the "
    "available tools. Think carefully, call tools with valid JSON arguments when "
    "needed, inspect observations, and provide a clear final answer once solved."
)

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
    tool_schemas = [tool.to_llm_schema() for tool in tools.values()]
    messages: list[dict[str, Any]] = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": question},
    ]
    steps: list[dict[str, Any]] = []

    for step_num in range(1, max_steps + 1):
        response = llm_client(messages, tool_schemas)

        if response.get("type") == "final":
            return AgentResult(
                status="completed",
                answer=response.get("content"),
                steps=steps,
                total_steps=step_num,
            )

        if response.get("type") == "tool_call":
            tool_name = response.get("tool_name")
            arguments = response.get("arguments", {})

            start = time.perf_counter()
            if tool_name not in tools:
                observation: dict[str, Any] = {
                    "ok": False,
                    "error": f"Unknown tool: {tool_name}",
                }
            else:
                observation = tools[tool_name].run(arguments)
            duration_ms = round((time.perf_counter() - start) * 1000, 2)

            messages.append({
                "role": "assistant",
                "content": json.dumps(response),
            })
            messages.append({
                "role": "tool",
                "tool_name": tool_name,
                "content": json.dumps(observation),
            })

            steps.append({
                "step": step_num,
                "tool_name": tool_name,
                "arguments": arguments,
                "observation": observation,
                "duration_ms": duration_ms,
            })
        else:
            return AgentResult(
                    status="error",
                    answer=None,
                    steps=steps,
                    total_steps=max_steps,
                )

    return AgentResult(
        status="max_steps_exceeded",
        answer=None,
        steps=steps,
        total_steps=max_steps,
    )
