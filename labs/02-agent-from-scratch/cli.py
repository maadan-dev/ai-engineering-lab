"""CLI entrypoint for Lab 02: Pure-Python Tool-Calling Agent.

Usage (once you wire up your LLM client in agent.py + cli.py):
    python cli.py "What is the hotel budget in Lagos for 3 nights in USD?"
"""

from __future__ import annotations

import argparse
from pathlib import Path

from agent import run_agent
from tools import build_default_registry
from tracer import save_trace


def build_live_llm_client():
    """Return a callable LLM client (e.g., Groq, OpenAI-compatible, or HF Inference).

    Your callable should match the signature expected by ``run_agent``:
        llm_client(messages: list[dict], tool_schemas: list[dict]) -> dict
    returning either:
        {"type": "final", "content": "...", "usage": {...}}
    or:
        {"type": "tool_call", "name": "...", "arguments": {...}, "thought": "...", "usage": {...}}

    Remember to read your API key from environment variables (never hardcode keys!).
    """
    raise NotImplementedError("TODO(Lab 02): Connect your raw LLM client (Groq / OpenAI / HF).")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run your pure-Python tool-calling agent.")
    parser.add_argument("question", help="User question for the agent to solve.")
    parser.add_argument("--max-steps", type=int, default=6, help="Maximum Thought-Action-Observation steps.")
    parser.add_argument(
        "--notes-dir",
        type=Path,
        default=Path(__file__).parent / "sample_notes",
        help="Directory of local .md/.txt notes for search_notes.",
    )
    args = parser.parse_args()

    registry = build_default_registry(args.notes_dir)
    llm_client = build_live_llm_client()
    result = run_agent(
        question=args.question,
        llm_client=llm_client,
        tools=registry,
        max_steps=args.max_steps,
    )
    trace_path = save_trace(result, traces_dir=Path(__file__).parent / "traces")
    print(f"\nStatus: {result.status} ({result.total_steps} steps)")
    print(f"Answer: {result.answer}")
    print(f"Trace saved to: {trace_path}")


if __name__ == "__main__":
    main()
