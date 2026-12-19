"""CLI entrypoint for Lab 02: Pure-Python Tool-Calling Agent.

Usage (after copying .env.example -> .env and setting GROQ_API_KEY):
    python cli.py "What is the hotel budget in Lagos for 3 nights in USD?"
"""

from __future__ import annotations

import argparse
import json
import os
from dataclasses import asdict
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv

from agent import run_agent
from tools import build_default_registry
from tracer import save_trace

GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"


def _to_provider_messages(messages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Translate our simple internal message list into Groq's expected message roles.

    Groq rejects `role: "tool"` unless paired with a provider `tool_call_id`.
    Converting tool observations into clear user observation turns keeps `agent.py`
    provider-agnostic while working cleanly across Groq, OpenAI, and HF Inference.
    """
    api_messages: list[dict[str, Any]] = []
    for msg in messages:
        role = msg.get("role", "user")
        content = msg.get("content", "")
        if role == "tool":
            tool_name = msg.get("tool_name", "unknown_tool")
            api_messages.append(
                {
                    "role": "user",
                    "content": f"Tool observation from `{tool_name}`: {content}",
                }
            )
        else:
            api_messages.append({"role": role, "content": str(content)})
    return api_messages


def build_live_llm_client():
    """Return a callable raw-HTTP Groq client matching `run_agent`'s protocol."""
    load_dotenv(Path(__file__).parent / ".env")
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError(
            "Missing GROQ_API_KEY. Copy labs/02-agent-from-scratch/.env.example "
            "to .env and add your free key from https://console.groq.com/keys."
        )
    model = os.getenv("LLM_MODEL", "openai/gpt-oss-120b").strip()

    def call_llm(messages: list[dict[str, Any]], tool_schemas: list[dict[str, Any]]) -> dict[str, Any]:
        # 1. Headers (auth badge) + 2. JSON payload (the letter)
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": model,
            "messages": _to_provider_messages(messages),
            "tools": tool_schemas,
            "tool_choice": "auto",
            "temperature": 0.0,
        }

        # 3. Send HTTP POST and fail loudly (with provider details) on 4xx/5xx errors
        response = httpx.post(GROQ_CHAT_URL, headers=headers, json=payload, timeout=30.0)
        if response.is_error:
            raise RuntimeError(f"Groq API error {response.status_code}: {response.text}")

        # 4. Unpack the JSON response dict
        data = response.json()
        msg = data["choices"][0]["message"]
        tool_calls = msg.get("tool_calls") or []

        if tool_calls:
            fn = tool_calls[0]["function"]
            raw_args = fn.get("arguments") or "{}"
            try:
                parsed_args = json.loads(raw_args) if isinstance(raw_args, str) else raw_args
            except json.JSONDecodeError:
                parsed_args = {}
            return {
                "type": "tool_call",
                "tool_name": fn["name"],
                "arguments": parsed_args,
                "thought": msg.get("content") or "",
            }

        return {
            "type": "final",
            "content": msg.get("content") or "",
        }

    return call_llm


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
    trace_payload = {"question": args.question, **asdict(result)}
    trace_path = save_trace(trace_payload, traces_dir=Path(__file__).parent / "traces")

    print(f"\nStatus: {result.status} ({result.total_steps} steps)")
    for step in result.steps:
        print(f"  Step {step['step']}: {step['tool_name']}({step['arguments']}) -> {step['observation']}")
    print(f"\nAnswer: {result.answer}")
    print(f"Trace saved to: {trace_path}")


if __name__ == "__main__":
    main()
