"""Lab 02 — Structured JSON Execution Trace Logger."""

from pathlib import Path
from typing import Any


def save_trace(trace: dict[str, Any], traces_dir: Path) -> Path:
    """Persist an agent run trace as formatted JSON inside `traces_dir`.

    Creates `traces_dir` if missing and returns the written file path.
    """
    raise NotImplementedError("Implement save_trace in tracer.py")
