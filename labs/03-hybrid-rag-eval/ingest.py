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
    if max_words <= 0 or overlap_words < 0 or overlap_words >= max_words:
        raise ValueError(
          f"Expected valid max_words and overlap_words, got size={max_words}, overlap={overlap_words}"
        )
    words = text.split()
    if not words:
        return []
    result = []
    curr = []
    for word in words:
        if len(curr) == max_words:
            result.append(" ".join(curr))
            curr = curr[max_words - overlap_words:]
        curr.append(word)
    if curr:
        result.append(" ".join(curr))
    return result

def split_sections(markdown_text: str) -> list[tuple[str, str]]:
    sections: list[tuple[str, str]] = []
    section = "Introduction"
    body_lines: list[str] = []

    def flush() -> None:
        body = "\n".join(body_lines).strip()
        if body:
            sections.append((section, body))

    for line in markdown_text.splitlines():
        if line.startswith(("# ", "## ", "### ")):
            flush()
            section = line.lstrip("#").strip()
            body_lines = []
        else:
            body_lines.append(line)

    flush()
    return sections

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
    chunks = []
    chunk_idx = 0
    for section, body in split_sections(markdown_text):
        for text in split_with_overlap(body, max_words=max_words, overlap_words=overlap_words):
            chunks.append(
                  Chunk(
                  chunk_id=f"{doc_id}::chunk_{chunk_idx}",
                  doc_id=doc_id,
                  section=section,
                  category=category,
                  chunk_index=chunk_idx,
                  text=text,
                  metadata={
                      "doc_id": doc_id,
                      "section": section,
                      "category": category
                  }
              )
            )
            chunk_idx += 1
    return chunks

    

def load_corpus_chunks(
    corpus_dir: Path,
    max_words: int = 120,
    overlap_words: int = 20,
) -> list[Chunk]:
    """Load and chunk all ``.md`` and ``.txt`` files in ``corpus_dir`` (sorted by filename)."""
    chunks: list[Chunk] = []
    for file_path in sorted(corpus_dir.iterdir(), key=lambda p: p.name):
        if file_path.is_file() and file_path.suffix.lower() in {".md", ".txt"}:
            text = file_path.read_text(encoding="utf-8")
            doc_chunks = chunk_markdown_document(
                doc_id=file_path.stem,
                markdown_text=text,
                max_words=max_words,
                overlap_words=overlap_words,
            )
            chunks.extend(doc_chunks)

    return chunks