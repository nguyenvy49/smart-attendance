import cv2
import numpy as np
from typing import List
from app.services.insightface_engine import engine

class FeatureExtractor:
    def __init__(self, embedding_dim: int = 512):
        self.embedding_dim = embedding_dim
        engine.initialize()

    def extract_embedding(self, face_image: np.ndarray) -> List[float]:
        """
        Extracts a normalized 512-dimensional biometric feature embedding vector.
        Priority 1: Deep Learning ArcFace (MobileFaceNet/InsightFace ONNX).
        Priority 2: Classical Multiscale DCT Frequency decomposition fallback.
        """
        if face_image is None or face_image.size == 0:
            return [0.0] * self.embedding_dim

        # 1. State-of-the-Art Deep Learning ArcFace Embedding
        if engine.is_available:
            try:
                arcface_vec = engine.extract_from_crop(face_image)
                if arcface_vec is not None and len(arcface_vec) == self.embedding_dim:
                    return arcface_vec
            except Exception as e:
                print(f"[FeatureExtractor] ArcFace extraction error: {e}")

        # 2. Classical Multiscale DCT Fallback (112x112 ArcFace crop geometry)
        resized = cv2.resize(face_image, (112, 112))
        gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY) if len(resized.shape) == 3 else resized
        equalized = cv2.equalizeHist(gray)

        dct = cv2.dct(np.float32(equalized))
        zigzag = dct[:24, :24].flatten()

        vector = zigzag[:self.embedding_dim]
        if len(vector) < self.embedding_dim:
            vector = np.pad(vector, (0, self.embedding_dim - len(vector)))

        norm = np.linalg.norm(vector)
        if norm > 1e-6:
            vector = vector / norm
        else:
            vector = np.zeros(self.embedding_dim)

        return [float(x) for x in vector]

    @staticmethod
    def compute_similarity(vector_a: List[float], vector_b: List[float]) -> float:
        """Computes Cosine Similarity between two 512-d normalized vectors."""
        a = np.array(vector_a, dtype=np.float32)
        b = np.array(vector_b, dtype=np.float32)

        norm_a = np.linalg.norm(a)
        norm_b = np.linalg.norm(b)

        if norm_a < 1e-6 or norm_b < 1e-6:
            return 0.0

        return float(np.dot(a, b) / (norm_a * norm_b))
