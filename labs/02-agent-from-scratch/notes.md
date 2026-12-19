# Lab 02: Pure-Python Tool-Calling Agent — Learning Notes

**Date Started:** 2026-12-18  
**Date Completed:** 2026-12-19  

## 1. Key Concepts That Clicked
- **What an AI agent actually is at the code level:** Just a bounded `for` loop (`1 .. max_steps`) maintaining a `messages` history where an LLM either calls a registered Python tool or emits a final answer — zero framework magic needed.
- **Security against prompt injection (`ast` vs. `eval()`):** Raw `eval()` executes arbitrary Python code if an attacker tricks the LLM with a malicious prompt. Parsing with `ast.parse(..., mode="eval")` and walking a strict 4-node whitelist (`Expression`, numeric non-bool `Constant`, `BinOp`, `UnaryOp`) blocks `ast.Call`, `ast.Name`, and `ast.Attribute` before anything can execute.
- **Graceful error observations:** Catching both Pydantic `ValidationError` and tool runtime exceptions (and unknown tool names) inside `{"ok": False, "error": ...}` keeps the service alive and lets the LLM inspect the observation and self-correct on the next turn.
- **Execution tracing (`total_steps` vs. `steps`):** `total_steps` counts total LLM turns (including the final-answer turn), while `steps` records each tool execution with arguments, observation, and `duration_ms`.
- **What I want to drill next:** I wrote `tracer.py`, `tools.py`, and `agent.py` myself (passing all 10 offline tests), and had help wiring the raw HTTP wrapper in `cli.py` due to burnout. Next gap to close: do 5–10 small `httpx` API drills so calling REST/LLM endpoints feels as natural as array/string problems.

## 2. Bugs I Hit & Live-Run Observations
- **Bug 1 (`search_notes` returned empty `[]` + `Path` error):**
  - **Root Cause:** Missed `()` on `path.suffix.lower()` (comparing a method object to `{".md", ".txt"}`), appended files even when `matching_lines` was empty, and stored a `WindowsPath` object instead of `path.name`.
  - **Fix:** Called `.lower()`, guarded append with `if matching_lines:`, and stored `path.name`.
- **Bug 2 (`ToolSpec.run` could still crash on runtime errors):**
  - **Root Cause:** Initially only wrapped Pydantic validation in `try/except ValidationError` and left `self.func(...)` outside `try`, so `ValueError` from unsupported currency or blocked calculator expressions would crash the loop.
  - **Fix:** Wrapped both schema validation and `self.func(...)` inside `try ... except Exception as e:`.
- **Bug 3 (`safe_calculator` AST typos & missing call):**
  - **Root Cause:** Typed `ast.Usub` instead of `ast.USub`, raised `TypeError` instead of `ValueError` on non-numeric constants, and defined `_eval(node)` without calling `_eval(tree)`.
  - **Fix:** Fixed `ast.USub`, raised `ValueError`, and returned `{"expression": expression, "value": float(_eval(tree))}`.
- **Bug 4 (`tracer.py` regression):**
  - **Root Cause:** Accidentally changed `timezone.utc` to `datetime.utc` during an edit; caught immediately by running the full `pytest` suite.
  - **Fix:** Restored `datetime.now(timezone.utc)`.
- **Live Run Observation #1 (Groq `404 Not Found`):**
  - **Root Cause:** `llama-3.3-70b-versatile` was retired on Groq.
  - **Fix:** Queried `/openai/v1/models`, switched `LLM_MODEL` to `openai/gpt-oss-120b` in `.env`, and logged provider `response.text` on HTTP errors.
- **Live Run Observation #2 (Keyword noise & skipped calculator tool):**
  - **What happened:** On `"What is the hotel budget in Lagos for 3 nights in USD?"`, the model ran 3 turns (`search_notes` → `convert_currency(85000, NGN, USD)` → final answer `$159.38`). Two real-world quirks appeared in the trace:
    1. Searching `"Lagos hotel budget 3 nights"` matched the digit `"3"` against `FIN-03` and `"3 days"` in unrelated notes — demonstrating why **Lab 03 (BM25 IDF weighting + Dense Hybrid RAG)** is needed over naive substring matching.
    2. The 120B model skipped `calculator` and multiplied `85,000 × 3` mentally because `SYSTEM_PROMPT` didn't explicitly forbid mental arithmetic — showing why production agents need strict prompt rules when deterministic math is required.

## 3. My 2-Minute Plain-English Explanation (Without Looking at Code)
> An AI agent isn't magic — it's a bounded Python loop that gives an LLM access to external tools (regular Python functions with typed schemas) so it can work step by step instead of guessing in a single text response. At each turn, the model either picks a tool or gives a final answer. Before any tool runs, we validate arguments with Pydantic and sandbox dangerous operations — for example, parsing arithmetic with Python's `ast` module instead of `eval()` so prompt injection can never run arbitrary code. If the model hallucinates a nonexistent tool or passes bad arguments, we never crash; we pass a structured error observation back into `messages` so the model can see what went wrong and recover on the next turn, while capping iterations with `max_steps` and logging every turn to a JSON trace.

## 4. Self-Check Gate
- [x] Wrote first draft of core agent (`tracer.py`, `tools.py`, `agent.py`) myself (with guided review; `cli.py` HTTP wrapper assisted and commented for follow-up API drills)
- [x] All 10 offline `pytest` tests pass cleanly (`10 passed in 0.33s`) + verified live multi-step Groq run & JSON trace
- [x] Answered Verbal Defense questions in plain English without looking at code
