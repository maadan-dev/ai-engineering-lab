"""Lab 02 — Tool Registry & Deterministic Tools (Zero Frameworks, Zero eval())."""

from pathlib import Path
from typing import Any, Callable
from pydantic import BaseModel, Field


class CalculatorInput(BaseModel):
    expression: str = Field(..., min_length=1, description="Safe arithmetic expression.")


class SearchNotesInput(BaseModel):
    query: str = Field(..., min_length=1, description="Keywords to search in local notes.")
    max_results: int = Field(default=3, ge=1, le=10)


class ConvertCurrencyInput(BaseModel):
    amount: float = Field(..., ge=0)
    from_currency: str = Field(..., min_length=3, max_length=3)
    to_currency: str = Field(..., min_length=3, max_length=3)


class ToolSpec:
    """Wraps a deterministic Python function with a Pydantic input schema."""

    def __init__(
        self,
        name: str,
        description: str,
        input_schema: type[BaseModel],
        func: Callable[..., dict[str, Any]],
    ) -> None:
        self.name = name
        self.description = description
        self.input_schema = input_schema
        self.func = func

    def to_llm_schema(self) -> dict[str, Any]:
        """Return an OpenAI/Groq-compatible function/tool JSON schema dict."""
        raise NotImplementedError("Implement ToolSpec.to_llm_schema in tools.py")

    def run(self, raw_args: dict[str, Any]) -> dict[str, Any]:
        """Validate `raw_args` with `self.input_schema` and execute `self.func`.

        Must NEVER crash the agent loop on validation or runtime errors:
        return `{"ok": True, "result": ...}` on success or
        `{"ok": False, "error": "..."}` on failure.
        """
        raise NotImplementedError("Implement ToolSpec.run in tools.py")


def safe_calculator(expression: str) -> dict[str, Any]:
    """Safely evaluate basic arithmetic (+, -, *, /, **, parentheses) using `ast`.

    Requirements:
        - NEVER use Python's built-in `eval()` or `exec()`.
        - Reject attribute access, function calls, imports, names, or unknown AST nodes
          by raising ValueError.
        - Return `{"expression": expression, "value": <float>}`.
    """
    raise NotImplementedError("Implement safe_calculator using Python ast in tools.py")


def search_notes(query: str, max_results: int = 3, notes_dir: Path | None = None) -> dict[str, Any]:
    """Search `.md`/`.txt` files in `notes_dir` (default: `sample_notes/`).

    Return `{"query": query, "matches": [{"file": ..., "snippet": ...}, ...]}`.
    """
    raise NotImplementedError("Implement search_notes in tools.py")


def convert_currency(amount: float, from_currency: str, to_currency: str) -> dict[str, Any]:
    """Convert between NGN, USD, EUR, and GBP using fixed deterministic rates.

    Raise ValueError for unsupported currencies.
    Return `{"amount": amount, "from": ..., "to": ..., "converted": <float>}`.
    """
    raise NotImplementedError("Implement convert_currency in tools.py")


def build_default_registry(notes_dir: Path | None = None) -> dict[str, ToolSpec]:
    """Return a dict mapping tool name -> ToolSpec for all 3 default tools."""
    raise NotImplementedError("Implement build_default_registry in tools.py")
