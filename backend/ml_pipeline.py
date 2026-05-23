"""
ml_pipeline.py — Top-level orchestrator for the InsightForge AI pipeline.

Execution order:
  1. data_processing   → clean text, split into chunks
  2. concept_extractor → extract + score concepts
  3. clustering_engine → embed, cluster (KMeans), build FAISS index, generate edges
  4. quiz_generator    → build MC questions from extracted concepts

Also computes learning insights:
  - top 5 most frequent topics
  - top 5 most important concepts
  - cluster sizes
  - average importance score
"""

import logging
import time
from typing import Dict, Any

from data_processing import clean_text, split_into_chunks
from concept_extractor import extract_concepts
from clustering_engine import run_clustering_pipeline
from quiz_generator import generate_quiz

logger = logging.getLogger(__name__)


def compute_insights(concepts: list, relations: list) -> Dict[str, Any]:
    """
    Derive learning analytics from extracted + clustered concepts.

    Returns:
      top_frequent  — top 5 concepts by frequency
      top_important — top 5 concepts by importance score
      cluster_sizes — dict { cluster_id → count }
      avg_importance — mean importance across all concepts
      total_relations — number of semantic edges
    """
    if not concepts:
        return {}

    top_frequent = sorted(concepts, key=lambda c: c['frequency'], reverse=True)[:5]
    top_important = sorted(concepts, key=lambda c: c['importance'], reverse=True)[:5]

    cluster_sizes: Dict[int, int] = {}
    for c in concepts:
        cluster_sizes[c['cluster']] = cluster_sizes.get(c['cluster'], 0) + 1

    avg_importance = sum(c['importance'] for c in concepts) / len(concepts)

    return {
        'top_frequent': [{'name': c['name'], 'frequency': c['frequency']} for c in top_frequent],
        'top_important': [{'name': c['name'], 'importance': round(c['importance'], 3)} for c in top_important],
        'cluster_sizes': cluster_sizes,
        'avg_importance': round(avg_importance, 3),
        'total_concepts': len(concepts),
        'total_relations': len(relations),
        'total_clusters': len(cluster_sizes),
    }


async def run_pipeline(text: str) -> Dict[str, Any]:
    """
    Full async-compatible pipeline entry point.
    Returns dict with: concepts, relations, quiz, insights, processing_time_ms
    """
    start = time.perf_counter()
    logger.info(f"Pipeline start — text length: {len(text)} chars")

    # ── Step 1: Clean & chunk ──────────────────────────────────────
    cleaned = clean_text(text)
    if len(cleaned) < 100:
        raise ValueError("Text too short — please provide at least a paragraph.")

    chunks = split_into_chunks(cleaned, chunk_size=400, overlap=40)
    logger.info(f"Produced {len(chunks)} text chunks")

    # ── Step 2: Extract concepts ───────────────────────────────────
    raw_concepts = extract_concepts(cleaned, chunks, max_concepts=20)
    if not raw_concepts:
        raise ValueError("Could not extract any concepts from the provided text.")

    # ── Step 3: Cluster + build graph ──────────────────────────────
    concepts, relations = run_clustering_pipeline(raw_concepts)

    # ── Step 4: Generate quiz ──────────────────────────────────────
    quiz = generate_quiz(concepts, n_questions=6)

    # ── Step 5: Compute insights ───────────────────────────────────
    insights = compute_insights(concepts, relations)

    elapsed_ms = round((time.perf_counter() - start) * 1000)
    logger.info(f"Pipeline complete in {elapsed_ms}ms — {len(concepts)} concepts, {len(relations)} edges")

    return {
        'concepts': concepts,
        'relations': relations,
        'quiz': quiz,
        'insights': insights,
        'processing_time_ms': elapsed_ms,
    }
