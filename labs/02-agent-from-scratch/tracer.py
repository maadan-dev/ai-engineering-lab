"""Lab 02 — Structured JSON Execution Trace Logger."""

from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any
from uuid import uuid4

def save_trace(trace: dict[str, Any], traces_dir: Path) -> Path:
    """Persist an agent run trace as formatted JSON inside `traces_dir`.

    Creates `traces_dir` if missing and returns the written file path.
    """
    traces_dir.mkdir(parents=True, exist_ok=True)
    now = datetime.now(timezone.utc)
    timestamp = now.strftime("%Y-%m-%dT%H-%M-%S")
    short_id = uuid4().hex[:8]
    filename = f"{timestamp}_{short_id}.json"
    json_text = json.dumps(trace, default=str, ensure_ascii=False, indent=2)

    filepath = traces_dir / filename
    filepath.write_text(json_text, encoding="utf-8")
    return filepath