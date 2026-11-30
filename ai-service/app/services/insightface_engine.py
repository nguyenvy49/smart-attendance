import os
import cv2
import numpy as np
from typing import List, Dict, Any, Optional

class InsightFaceEngine:
    _instance = None
    _app = None
    _initialized = False

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(InsightFaceEngine, cls).__new__(cls)
        return cls._instance

    def initialize(self):
        if self._initialized:
            return

        try:
            from insightface.app import FaceAnalysis

            # Determine models directory
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            local_models_dir = os.path.join(base_dir, "models", "buffalo_s")

            if os.path.exists(local_models_dir):
                root_path = base_dir
            else:
                root_path = os.path.expanduser("~/.insightface")

            self._app = FaceAnalysis(
                name="buffalo_s",
                root=root_path,
                allowed_modules=["detection", "recognition"],
                providers=["CPUExecutionProvider"]
            )
            # Use 320x320 or 640x640 detection size for high speed & accuracy
            self._app.prepare(ctx_id=0, det_size=(320, 320))
            self._initialized = True
            print(f"[InsightFaceEngine] Loaded ArcFace Deep Learning models from: {root_path}")
        except Exception as e:
            print(f"[InsightFaceEngine] Warning: Could not initialize InsightFace ({e}). Falling back to classical CV.")
            self._app = None
            self._initialized = False

    @property
    def is_available(self) -> bool:
        return self._initialized and self._app is not None

    def get_faces(self, image: np.ndarray):
        """Runs SCRFD Face Detector on image."""
        if not self.is_available or image is None or image.size == 0:
            return []
        try:
            return self._app.get(image)
        except Exception as e:
            print(f"[InsightFaceEngine] Detection error: {e}")
            return []

    def extract_from_crop(self, face_crop: np.ndarray) -> Optional[List[float]]:
        """
        Extracts 512-d normalized embedding directly from a face crop using ArcFace ONNX.
        """
        if not self.is_available or face_crop is None or face_crop.size == 0:
            return None
        try:
            rec = self._app.models.get("recognition")
            if rec is None:
                return None

            # ArcFace expects 112x112 standard input
            resized = cv2.resize(face_crop, (112, 112))
            feat = rec.get_feat(resized).flatten()

            norm = np.linalg.norm(feat)
            if norm > 1e-6:
                feat = feat / norm
            else:
                feat = np.zeros(512, dtype=np.float32)

            return [float(x) for x in feat]
        except Exception as e:
            print(f"[InsightFaceEngine] Crop extraction error: {e}")
            return None

# Singleton instance
engine = InsightFaceEngine()
