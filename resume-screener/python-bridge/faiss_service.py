"""
FAISS vector index for candidate embeddings.
Persists to disk so the index survives restarts.
"""

import os
import json
import pickle
import numpy as np
import faiss


class FaissService:
    def __init__(self, index_path: str, embedder):
        self.index_path = index_path
        self.embedder = embedder
        self.meta_path = index_path + ".meta.pkl"
        os.makedirs(os.path.dirname(index_path) if os.path.dirname(index_path) else ".", exist_ok=True)

        # candidate_id → faiss internal index position
        self.id_map: dict[int, int] = {}
        self.positions: list[int] = []  # position → candidate_id

        if os.path.exists(index_path) and os.path.exists(self.meta_path):
            self.index = faiss.read_index(index_path)
            with open(self.meta_path, "rb") as f:
                meta = pickle.load(f)
                self.id_map = meta["id_map"]
                self.positions = meta["positions"]
        else:
            # HNSW index — fast approximate nearest neighbour
            dim = 1536  # text-embedding-3-small dimension
            self.index = faiss.IndexHNSWFlat(dim, 32)
            self.index.hnsw.efSearch = 64

    def add_candidate(self, candidate_id: int, text: str):
        embedding = self._embed(text)
        vec = np.array([embedding], dtype=np.float32)

        if candidate_id in self.id_map:
            # Update — FAISS HNSW doesn't support deletion, so we just re-add
            # In production: use IDMap or rebuild periodically
            pass

        pos = self.index.ntotal
        self.index.add(vec)
        self.id_map[candidate_id] = pos
        self.positions.append(candidate_id)
        self._save()

    def search(self, query_text: str, top_k: int = 20) -> list[dict]:
        if self.index.ntotal == 0:
            return []

        embedding = self._embed(query_text)
        vec = np.array([embedding], dtype=np.float32)

        k = min(top_k, self.index.ntotal)
        distances, indices = self.index.search(vec, k)

        results = []
        for dist, idx in zip(distances[0], indices[0]):
            if idx == -1 or idx >= len(self.positions):
                continue
            candidate_id = self.positions[idx]
            # Convert L2 distance to similarity score (0-1)
            score = float(1 / (1 + dist))
            results.append({
                "candidate_id": candidate_id,
                "score": round(score, 4),
                "distance": round(float(dist), 4)
            })

        results.sort(key=lambda x: x["score"], reverse=True)
        return results

    def _embed(self, text: str) -> list[float]:
        # Truncate to ~8000 chars to stay within token limits
        return self.embedder.embed_query(text[:8000])

    def _save(self):
        faiss.write_index(self.index, self.index_path)
        with open(self.meta_path, "wb") as f:
            pickle.dump({"id_map": self.id_map, "positions": self.positions}, f)
