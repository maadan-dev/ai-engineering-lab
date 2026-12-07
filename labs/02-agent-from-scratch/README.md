# Lab 02: Pure-Python Tool-Calling Agent (`02-agent-from-scratch`)

> **Rule:** This file is a **build specification only** — no solution code is included. Build the entire agent loop in pure Python without agent frameworks so you permanently own how agents work before using `smolagents` or `LangGraph`.

## Goal
Build a reliable, inspectable **ReAct / Tool-Calling Agent** from scratch using only a raw LLM HTTP/SDK client (e.g., Groq, OpenAI-compatible API, or Hugging Face Inference API) and Python standard library + Pydantic. No LangChain, no LlamaIndex, no `smolagents`, no `LangGraph`.

## Prerequisites (Complete in Tracker First)
- `M2.1` HF Agents Course Unit 0: Setup & Onboarding
- `M2.2` HF Agents Course Unit 1: What Are Agents, Messages & Tools?
- `M2.3` HF Agents Course Unit 1: Thought–Action–Observation Cycle & Dummy Agent
- `M2.4` HF Agents Course Unit 1: First Agent Tutorial & Unit 1 Quiz

---

## What You Must Build

### 1. Tool Registry & Schema Generator (`tools.py`)
Create a clean tool abstraction and implement **at least 3 real, deterministic tools**:
1. **`calculator`** — safely evaluates math expressions (use Python's `ast` module — **never** raw `eval()`!).
2. **`search_notes`** — searches a small local folder of `.md`/`.txt` knowledge files (create 4–5 small sample notes) and returns matching snippets with filenames.
3. **`unit_or_currency_converter`** (or **`get_file_stats`** / **`date_calculator`**) — a deterministic structured tool with typed parameters so you can test multi-step chaining (e.g., look up a policy number in notes → calculate a total → convert units/dates).

Every tool must define:
- `name`, `description`, and a **Pydantic input schema** (validated before execution!).
- Structured return payload (never crash the agent loop if a tool throws an error — return a clean structured error observation so the LLM can recover!).

### 2. Core Agent Loop (`agent.py`)
Implement `run_agent(question: str, max_steps: int = 6) -> AgentResult`:
- Maintain an explicit `messages` list (system prompt + user query + assistant tool calls + tool observations).
- At each step (`1 .. max_steps`):
  1. Call the LLM with your tool schemas (using native function/tool calling OR a strict JSON action schema).
  2. If the LLM produces a final answer (no tool call), terminate cleanly and return `AgentResult(status="completed", ...)`.
  3. If the LLM requests a tool call:
     - Verify the tool exists in your registry (if hallucinated tool name → feed an explicit error observation back to the LLM).
     - Validate arguments against the tool's Pydantic schema (if invalid args → feed the validation error back to the LLM to self-correct).
     - Execute the tool with a timeout/exception catch and append the observation to `messages`.
- **Guardrails:**
  - Hard cap at `max_steps` → return `status="max_steps_exceeded"` (never infinite-loop!).
  - Track total latency, step count, and token usage (if returned by API).

### 3. Execution Trace Logger (`tracer.py`)
- Save every agent run as a structured JSON trace file in `traces/` showing:
  - Question, timestamp, model name
  - Every step: thought/tool requested, raw arguments, validated/error status, tool output, step duration (ms)
  - Final answer and stop reason (`completed`, `max_steps_exceeded`, `error`)

### 4. CLI Entrypoint & Evaluation Suite (`cli.py` + `tests/`)
- Run queries from the terminal (`python cli.py "Your question"`).
- Write automated tests using a **mock LLM client** (so tests run offline, fast, and deterministically!) covering:
  - Single-tool call → final answer
  - Multi-step 2-tool chain → final answer
  - Hallucinated tool name recovery
  - Invalid tool argument recovery
  - Infinite loop hitting `max_steps` cleanly
  - Unsafe calculator input rejection (e.g., `__import__('os').system('echo hacked')`)

---

## Strict Constraints
- **Forbidden:** `langchain`, `langgraph`, `llama-index`, `smolagents`, `crewai`, `autogen`, `eval()`.
- **Allowed:** `pydantic`, `httpx` or official `groq`/`openai`/`huggingface_hub` client, `python-dotenv`, `pytest`.
- Never commit `.env` or API keys — include `.env.example`.

---

## Suggested Folder Layout
```text
labs/02-agent-from-scratch/
├── README.md
├── notes.md
├── .env.example
├── requirements.txt
├── sample_notes/       # 4-5 small .md files for search_notes
├── tools.py
├── agent.py
├── tracer.py
├── cli.py
└── tests/
    └── test_agent.py
```

---

## Acceptance Checklist
- [ ] Agent solves at least 3 multi-step real queries live via CLI and saves readable JSON traces.
- [ ] All offline mock-LLM tests pass (`pytest`), including hallucinated tool, bad args, unsafe math input, and `max_steps` cap.
- [ ] Zero framework dependencies in `requirements.txt`.
- [ ] `notes.md` documents one failure case you observed in live runs and how you fixed it.

## 2-Minute Verbal Defense Gate (Answer Out Loud Before Moving On)
1. Strip away all hype: what actually *is* an AI agent at the code level?
2. Why is feeding a structured tool-error observation back to the LLM better than raising an unhandled Python exception?
3. What are the 3 most common ways tool-calling agents fail in production, and how do your guardrails mitigate them?
4. When should you build a deterministic workflow instead of an autonomous agent loop?
