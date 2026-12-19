"""Lab 02 — Tool Registry & Deterministic Tools (Zero Frameworks, Zero eval())."""

import ast
import operator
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
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": self.input_schema.model_json_schema()
            }
        }

    def run(self, raw_args: dict[str, Any]) -> dict[str, Any]:
        """Validate `raw_args` with `self.input_schema` and execute `self.func`.

        Must NEVER crash the agent loop on validation or runtime errors:
        return `{"ok": True, "result": ...}` on success or
        `{"ok": False, "error": "..."}` on failure.
        """
        try:
            validated = self.input_schema(**raw_args)
            result = self.func(**validated.model_dump())
        except Exception as e:
            return {"ok": False, "error": str(e)}
        
        return {"ok": True, "result": result}

def safe_calculator(expression: str) -> dict[str, Any]:
    """Safely evaluate basic arithmetic (+, -, *, /, **, parentheses) using `ast`.

    Requirements:
        - NEVER use Python's built-in `eval()` or `exec()`.
        - Reject attribute access, function calls, imports, names, or unknown AST nodes
          by raising ValueError.
        - Return `{"expression": expression, "value": <float>}`.
    """
    try:
        tree = ast.parse(expression, mode="eval")
    except SyntaxError:
        raise ValueError("Invalid syntax")

    binary_ops = {
        ast.Add: operator.add,
        ast.Sub: operator.sub,
        ast.Mult: operator.mul,
        ast.Div: operator.truediv,
        ast.Pow: operator.pow
    }

    unary_ops = {
        ast.UAdd: operator.pos,
        ast.USub: operator.neg
    }

    def _eval(node):
        if isinstance(node, ast.Expression):
            return _eval(node.body)
        
        if isinstance(node, ast.Constant):
            if isinstance(node.value, (int, float)) and not isinstance(node.value, bool):
                return float(node.value)
            raise ValueError("Unsupported type")

        if isinstance(node, ast.BinOp):
            op_func = binary_ops.get(type(node.op))
            if op_func is None:
                raise ValueError("Unsupported operator")
            left = _eval(node.left)
            right = _eval(node.right)
            return op_func(left, right)

        if isinstance(node, ast.UnaryOp):
            op_func = unary_ops.get(type(node.op))
            if op_func is None:
                raise ValueError("Unsupported operator")
            operand = _eval(node.operand)
            return op_func(operand)

        raise ValueError("Unsupported")
    result = _eval(tree)
    return {"expression": expression, "value": result}

def search_notes(query: str, max_results: int = 3, notes_dir: Path | None = None) -> dict[str, Any]:
    """Search `.md`/`.txt` files in `notes_dir` (default: `sample_notes/`).

    Return `{"query": query, "matches": [{"file": ..., "snippet": ...}, ...]}`.
    """
    folder = notes_dir if notes_dir else (Path(__file__).parent / "sample_notes")
    matches = []
    words = query.lower().split()
    for path in sorted(folder.iterdir()):
        if path.is_file() and path.suffix.lower() in {".md", ".txt"}:
            text = path.read_text(encoding="utf-8")
            lines = text.splitlines()
            matching_lines = []
            for line in lines:
                if any(word in line.lower() for word in words):
                    matching_lines.append(line)
            if matching_lines:
                matches.append({"file": path.name, "snippet": "\n".join(matching_lines)})
            if len(matches) >= max_results:
                break
    return {"query": query, "matches": matches}
    

def convert_currency(amount: float, from_currency: str, to_currency: str) -> dict[str, Any]:
    """Convert between NGN, USD, EUR, and GBP using fixed deterministic rates.

    Raise ValueError for unsupported currencies.
    Return `{"amount": amount, "from": ..., "to": ..., "converted": <float>}`.
    """
    curr_std = {"USD": 1.0, "NGN": 1600.0, "EUR": 0.92, "GBP": 0.79}
    from_currency, to_currency = from_currency.upper(), to_currency.upper()
    if from_currency not in curr_std or to_currency not in curr_std:
        raise ValueError("Unsupported currencies")
    if from_currency == to_currency:
        return {"amount": amount, "from": from_currency, "to": to_currency, "converted": amount}

    converted = (amount / curr_std[from_currency]) * curr_std[to_currency]
    
    return {"amount": amount, "from": from_currency, "to": to_currency, "converted": round(converted, 2)}

def build_default_registry(notes_dir: Path | None = None) -> dict[str, ToolSpec]:
    """Return a dict mapping tool name -> ToolSpec for all 3 default tools."""
    return {
        "calculator": ToolSpec(
            name="calculator",
            description="Safely evaluate basic arithmetic expressions (+, -, *, /, **, parentheses).",
            input_schema=CalculatorInput,
            func=safe_calculator,
        ),
        "search_notes": ToolSpec(
            name="search_notes",
            description="Search local markdown and text notes for matching keywords.",
            input_schema=SearchNotesInput,
            func=lambda query, max_results=3: search_notes(
                query=query, max_results=max_results, notes_dir=notes_dir
            ),
        ),
        "convert_currency": ToolSpec(
            name="convert_currency",
            description="Convert an amount between supported currencies: USD, NGN, EUR, GBP.",
            input_schema=ConvertCurrencyInput,
            func=convert_currency,
        ),
    }

