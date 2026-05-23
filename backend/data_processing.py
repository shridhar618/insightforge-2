"""
data_processing.py — Text extraction and cleaning utilities.

Handles:
  - PDF text extraction via pdfplumber
  - Text normalization and sentence splitting
  - Stopword removal and basic NLP preprocessing
"""

import re
import logging
from pathlib import Path
from typing import Optional

import pdfplumber
import nltk

# Download required NLTK corpora (only on first run)
for corpus in ['stopwords', 'punkt', 'punkt_tab']:
    try:
        nltk.download(corpus, quiet=True)
    except Exception:
        pass

from nltk.corpus import stopwords
STOPWORDS = set(stopwords.words('english'))

logger = logging.getLogger(__name__)


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract full text from a PDF given its raw bytes."""
    import io
    text_parts = []
    try:
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text_parts.append(page_text)
    except Exception as e:
        logger.error(f"PDF extraction failed: {e}")
        raise ValueError(f"Could not read PDF: {e}")
    return "\n\n".join(text_parts)


def clean_text(text: str) -> str:
    """
    Normalize raw text:
      - Collapse multiple whitespace/newlines
      - Remove non-ASCII except basic punctuation
      - Strip headers/footers patterns
    """
    # Normalize whitespace
    text = re.sub(r'\r\n', '\n', text)
    text = re.sub(r'[ \t]+', ' ', text)
    text = re.sub(r'\n{3,}', '\n\n', text)

    # Remove page numbers and figure captions (common in academic PDFs)
    text = re.sub(r'\bPage \d+\b', '', text, flags=re.IGNORECASE)
    text = re.sub(r'\bFig(?:ure)?\.?\s*\d+\b', '', text, flags=re.IGNORECASE)

    # Strip very short lines (often headers/footers)
    lines = text.split('\n')
    lines = [l.strip() for l in lines if len(l.strip()) > 3]
    return '\n'.join(lines).strip()


def split_into_sentences(text: str) -> list[str]:
    """Split text into sentences using NLTK sentence tokenizer."""
    try:
        sentences = nltk.sent_tokenize(text)
    except Exception:
        # Fallback: split on period+space
        sentences = re.split(r'(?<=[.!?])\s+', text)
    return [s.strip() for s in sentences if len(s.strip()) > 20]


def split_into_chunks(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    """
    Split text into overlapping chunks for embedding.
    Chunk boundaries try to align with sentence ends.
    """
    sentences = split_into_sentences(text)
    chunks = []
    current = []
    current_len = 0

    for sent in sentences:
        sent_len = len(sent.split())
        if current_len + sent_len > chunk_size and current:
            chunks.append(' '.join(current))
            # Keep last N words as overlap
            overlap_words = ' '.join(current).split()[-overlap:]
            current = [' '.join(overlap_words)]
            current_len = len(overlap_words)
        current.append(sent)
        current_len += sent_len

    if current:
        chunks.append(' '.join(current))

    return [c for c in chunks if len(c.split()) > 10]
