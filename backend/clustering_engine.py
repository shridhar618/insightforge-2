"""
clustering_engine.py — Semantic clustering of concepts.

Pipeline:
  1. Encode concept names with sentence-transformers (all-MiniLM-L6-v2)
  2. Store embeddings in a FAISS flat index for similarity search
  3. Cluster with scikit-learn KMeans
  4. Build edge list based on cosine similarity threshold
  5. Return cluster assignments + relationship graph
"""

import logging
from typing import List, Dict, Tuple

import numpy as np
from sentence_transformers import SentenceTransformer
import faiss
from sklearn.cluster import KMeans
from sklearn.preprocessing import normalize
from sklearn.metrics.pairwise import cosine_similarity

logger = logging.getLogger(__name__)

# Use a compact, fast model suitable for CPU inference
_MODEL_NAME = "all-MiniLM-L6-v2"
_encoder: SentenceTransformer | None = None


def _get_encoder() -> SentenceTransformer:
    """Lazy-load the sentence transformer model (cached after first call)."""
    global _encoder
    if _encoder is None:
        logger.info(f"Loading SentenceTransformer: {_MODEL_NAME}")
        _encoder = SentenceTransformer(_MODEL_NAME)
    return _encoder


def encode_concepts(concept_names: List[str]) -> np.ndarray:
    """
    Encode a list of concept name strings into L2-normalized embeddings.
    Shape: (N, embedding_dim)
    """
    encoder = _get_encoder()
    embeddings = encoder.encode(concept_names, show_progress_bar=False, convert_to_numpy=True)
    # L2 normalize so cosine similarity = dot product
    return normalize(embeddings, norm='l2')


def build_faiss_index(embeddings: np.ndarray) -> faiss.IndexFlatIP:
    """
    Build an in-memory FAISS inner-product (cosine) index.
    IndexFlatIP on L2-normalized vectors = cosine similarity.
    """
    dim = embeddings.shape[1]
    index = faiss.IndexFlatIP(dim)
    index.add(embeddings.astype(np.float32))
    return index


def determine_optimal_k(n: int) -> int:
    """
    Heuristic for number of clusters:
    k = ceil(sqrt(n / 2)), clamped to [2, 8].
    """
    import math
    k = max(2, min(8, math.ceil(math.sqrt(n / 2))))
    return k


def cluster_concepts(embeddings: np.ndarray, k: int | None = None) -> np.ndarray:
    """
    Run KMeans on the embeddings.
    Returns cluster label array of shape (N,).
    """
    n = len(embeddings)
    if n < 2:
        return np.zeros(n, dtype=int)

    k = k or determine_optimal_k(n)
    k = min(k, n)  # can't have more clusters than samples

    kmeans = KMeans(n_clusters=k, random_state=42, n_init='auto', max_iter=300)
    labels = kmeans.fit_predict(embeddings)
    logger.info(f"KMeans: {k} clusters for {n} concepts")
    return labels


def build_relations(
    concept_names: List[str],
    embeddings: np.ndarray,
    index: faiss.IndexFlatIP,
    similarity_threshold: float = 0.45,
    max_neighbors: int = 3,
) -> List[Dict]:
    """
    For each concept, find its top-k most similar neighbors (via FAISS).
    Build an edge list where weight = cosine similarity.
    Only edges above similarity_threshold are included.

    Returns list of { source_id, target_id, weight }.
    """
    n = len(concept_names)
    # Search for max_neighbors + 1 (first result is always self)
    k_search = min(max_neighbors + 1, n)
    distances, indices = index.search(embeddings.astype(np.float32), k_search)

    edges = {}
    for i in range(n):
        for rank in range(1, k_search):  # skip self (rank 0)
            j = int(indices[i][rank])
            sim = float(distances[i][rank])
            if sim >= similarity_threshold and i != j:
                # Deduplicate undirected edges
                key = (min(i, j), max(i, j))
                if key not in edges or edges[key] < sim:
                    edges[key] = sim

    relations = [
        {
            'source': src + 1,   # 1-indexed to match concept IDs
            'target': tgt + 1,
            'weight': round(float(w), 3),
        }
        for (src, tgt), w in edges.items()
    ]
    return relations


def run_clustering_pipeline(concepts: List[Dict]) -> Tuple[List[Dict], List[Dict]]:
    """
    Full pipeline:
      concepts_in  → add 'cluster' field
      returns (concepts_with_clusters, relations)

    Each concept dict must have at minimum: { name, importance, frequency }
    Output concept dicts gain: { id, cluster }
    """
    if not concepts:
        return [], []

    names = [c['name'] for c in concepts]

    # 1. Encode
    embeddings = encode_concepts(names)

    # 2. Cluster
    labels = cluster_concepts(embeddings)

    # 3. FAISS index
    index = build_faiss_index(embeddings)

    # 4. Relations
    relations = build_relations(names, embeddings, index)

    # 5. Assemble enriched concept list (1-indexed IDs)
    enriched = []
    for i, (concept, label) in enumerate(zip(concepts, labels)):
        enriched.append({
            'id': i + 1,
            'name': concept['name'],
            'importance': concept['importance'],
            'frequency': concept['frequency'],
            'cluster': int(label),
        })

    return enriched, relations
