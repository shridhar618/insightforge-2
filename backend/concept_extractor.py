"""
concept_extractor.py — NLP-based concept extraction pipeline.

Strategy:
  1. spaCy NER + noun chunk extraction for candidate terms
  2. RAKE (Rapid Automatic Keyword Extraction) for multi-word keyphrases
  3. TF-IDF scoring to rank by importance across the document
  4. Deduplication via lemmatization + string similarity
"""

import re
import logging
from collections import Counter
from typing import List, Dict

import spacy
import numpy as np
from rake_nltk import Rake
from sklearn.feature_extraction.text import TfidfVectorizer

logger = logging.getLogger(__name__)

# Load spaCy model (small English model)
try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    logger.warning("spaCy model not found — run: python -m spacy download en_core_web_sm")
    nlp = None


def _normalize(text: str) -> str:
    """Lowercase, strip punctuation, collapse whitespace."""
    text = text.lower().strip()
    text = re.sub(r'[^\w\s-]', '', text)
    return re.sub(r'\s+', ' ', text)


def extract_noun_chunks(text: str) -> List[str]:
    """Use spaCy to extract noun chunks and named entities as concept candidates."""
    if nlp is None:
        return []
    doc = nlp(text[:100_000])  # spaCy limit guard
    candidates = set()

    # Named entities (ORG, PRODUCT, PERSON excluded for academic text)
    for ent in doc.ents:
        if ent.label_ not in ('PERSON', 'GPE', 'DATE', 'TIME', 'MONEY', 'PERCENT', 'CARDINAL', 'ORDINAL'):
            if len(ent.text.split()) <= 5:
                candidates.add(_normalize(ent.text))

    # Noun chunks — filter single stopwords and very long phrases
    for chunk in doc.noun_chunks:
        normalized = _normalize(chunk.root.text)  # use root for single-word
        if len(normalized) > 2 and normalized not in ('this', 'that', 'these', 'those', 'it'):
            candidates.add(normalized)
        # Multi-word chunk
        multi = _normalize(chunk.text)
        if 2 <= len(multi.split()) <= 4:
            candidates.add(multi)

    return list(candidates)


def extract_rake_keyphrases(text: str) -> List[str]:
    """RAKE extraction — good at multi-word technical phrases."""
    rake = Rake(min_length=1, max_length=4, include_repeated_phrases=False)
    rake.extract_keywords_from_text(text[:50_000])
    phrases = rake.get_ranked_phrases()[:60]
    return [_normalize(p) for p in phrases if len(p) > 3]


def compute_tfidf_scores(candidates: List[str], chunks: List[str]) -> Dict[str, float]:
    """
    Score each candidate concept using TF-IDF across document chunks.
    Returns a dict mapping concept → normalized importance score [0, 1].
    """
    if not candidates or not chunks:
        return {}

    # Build a mini corpus: each chunk is a document
    vectorizer = TfidfVectorizer(
        vocabulary={c: i for i, c in enumerate(candidates)},
        ngram_range=(1, 3),
        lowercase=True,
    )
    try:
        tfidf_matrix = vectorizer.fit_transform(chunks)
        # Sum TF-IDF scores across all chunks for each concept
        scores = np.asarray(tfidf_matrix.sum(axis=0)).flatten()
        max_score = scores.max() if scores.max() > 0 else 1.0
        return {c: float(scores[i] / max_score) for i, c in enumerate(candidates)}
    except Exception as e:
        logger.error(f"TF-IDF scoring failed: {e}")
        return {c: 0.5 for c in candidates}


def count_frequencies(candidates: List[str], full_text: str) -> Dict[str, int]:
    """Count how many times each concept term appears in the full text."""
    text_lower = full_text.lower()
    return {c: text_lower.count(c) for c in candidates}


def deduplicate_concepts(concepts: List[Dict]) -> List[Dict]:
    """
    Remove near-duplicate concepts:
      - Exact substring matches (keep longer / higher-importance)
      - Very similar normalized strings
    """
    filtered = []
    names = [c['name'] for c in concepts]

    for i, concept in enumerate(concepts):
        dominated = False
        for j, other in enumerate(concepts):
            if i == j:
                continue
            # If this concept name is a substring of a higher-importance one, discard it
            if (concept['name'] in other['name'] and
                    other['importance'] >= concept['importance'] - 0.05):
                dominated = True
                break
        if not dominated:
            filtered.append(concept)

    return filtered


def extract_concepts(text: str, chunks: List[str], max_concepts: int = 20) -> List[Dict]:
    """
    Main entry point.
    Returns a list of concept dicts:
      { name, importance, frequency }
    sorted by importance descending.
    """
    logger.info("Extracting concepts from text…")

    # 1. Collect raw candidates from spaCy + RAKE
    noun_chunks = extract_noun_chunks(text)
    rake_phrases = extract_rake_keyphrases(text)
    all_candidates = list(set(noun_chunks + rake_phrases))

    # Filter: minimum 3 chars, max 5 words, not purely numeric
    all_candidates = [
        c for c in all_candidates
        if 3 <= len(c) <= 60
        and len(c.split()) <= 5
        and not c.replace(' ', '').isnumeric()
    ]

    if not all_candidates:
        logger.warning("No candidates extracted — using fallback tokenization")
        # Simple fallback: top TF-IDF unigrams
        all_candidates = _fallback_candidates(text)

    # 2. Score with TF-IDF
    tfidf_scores = compute_tfidf_scores(all_candidates, chunks)

    # 3. Count frequencies
    frequencies = count_frequencies(all_candidates, text)

    # 4. Combine into concept objects and rank
    concepts = []
    for name in all_candidates:
        imp = tfidf_scores.get(name, 0.1)
        freq = frequencies.get(name, 0)
        if imp > 0.05 or freq > 1:
            concepts.append({
                'name': _title_case(name),
                'importance': round(imp, 4),
                'frequency': freq,
            })

    # Sort by importance
    concepts.sort(key=lambda x: x['importance'], reverse=True)

    # Deduplicate and cap
    concepts = deduplicate_concepts(concepts)[:max_concepts]

    logger.info(f"Extracted {len(concepts)} concepts")
    return concepts


def _fallback_candidates(text: str) -> List[str]:
    """Simple TF-IDF unigram fallback when spaCy/RAKE yield nothing."""
    vectorizer = TfidfVectorizer(
        stop_words='english',
        max_features=30,
        ngram_range=(1, 2),
    )
    try:
        vectorizer.fit([text])
        return list(vectorizer.get_feature_names_out())
    except Exception:
        return []


def _title_case(s: str) -> str:
    """Convert 'neural networks' → 'Neural Networks' for display."""
    LOWER_WORDS = {'and', 'or', 'of', 'in', 'the', 'a', 'an', 'for', 'to', 'with'}
    words = s.split()
    result = []
    for i, word in enumerate(words):
        if i == 0 or word not in LOWER_WORDS:
            result.append(word.capitalize())
        else:
            result.append(word)
    return ' '.join(result)
