"""Lab 03 — Part 1: Section-First Chunker & Corpus Ingestion.

Rule: Starter stub only — NO solution code included.
Implement the functions below so `pytest labs/03-hybrid-rag-eval` passes.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any


@dataclass
class Chunk:
    """A single retrievable text chunk with provenance metadata."""

    chunk_id: str
    doc_id: str
    section: str
    category: str
    chunk_index: int
    text: str
    metadata: dict[str, Any]


def split_with_overlap(
    text: str,
    max_words: int = 120,
    overlap_words: int = 20,
) -> list[str]:
    """Split a long text string into word windows of at most ``max_words``.

    Requirements:
    - Raise ``ValueError`` if ``max_words <= 0``, ``overlap_words < 0``,
      or ``overlap_words >= max_words``.
    - Strip outer whitespace; return ``[]`` if ``text`` has no words.
    - If total word count <= ``max_words``, return a single cleaned string.
    - Otherwise step forward by ``step = max_words - overlap_words`` words so
      consecutive chunks share ``overlap_words`` overlapping words and every
      chunk has ``<= max_words`` words without dropping the tail.
    """
    raise NotImplementedError("TODO(Lab 03): Implement split_with_overlap in ingest.py")


def chunk_markdown_document(
    doc_id: str,
    markdown_text: str,
    category: str = "general",
    max_words: int = 120,
    overlap_words: int = 20,
) -> list[Chunk]:
    """Chunk a Markdown document section-first, with word-length overlap fallback.

    Requirements:
    - Split the document on Markdown headings (lines starting with ``#``, ``##``,
      or ``###``). Use the heading text (stripped of leading ``#`` and spaces)
      as ``section`` (default ``"Introduction"`` for text before any heading).
    - If a section body exceeds ``max_words``, sub-chunk it with
      ``split_with_overlap(body, max_words=max_words, overlap_words=overlap_words)``.
    - Skip empty sections that contain no body words.
    - Assign unique ``chunk_id`` values (e.g., ``f"{doc_id}::chunk_{idx}"``) and
      sequential 0-based ``chunk_index`` across the document.
    - Populate ``metadata`` with at least ``doc_id``, ``section``, and ``category``.
    """
    raise NotImplementedError("TODO(Lab 03): Implement chunk_markdown_document in ingest.py")


def load_corpus_chunks(
    corpus_dir: Path,
    max_words: int = 120,
    overlap_words: int = 20,
) -> list[Chunk]:
    """Load and chunk all ``.md`` and ``.txt`` files in ``corpus_dir`` (sorted by filename)."""
    raise NotImplementedError("TODO(Lab 03): Implement load_corpus_chunks in ingest.py")
