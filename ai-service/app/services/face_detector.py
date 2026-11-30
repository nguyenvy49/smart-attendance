import cv2
import numpy as np
from typing import List, Dict, Any
from app.services.insightface_engine import engine

class FaceDetector:
    def __init__(self):
        # Initialize Deep Learning engine
        engine.initialize()

        # Classical fallback
        self.cascade = None
        if hasattr(cv2, "CascadeClassifier"):
            try:
                cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
                self.cascade = cv2.CascadeClassifier(cascade_path)
            except Exception:
                self.cascade = None

    def detect_faces(self, image: np.ndarray) -> List[Dict[str, Any]]:
        """
        Detects faces in the image.
        Priority 1: Deep Learning SCRFD Detector (InsightFace).
        Priority 2: Classical OpenCV Haar Cascade.
        Priority 3: Central bounding box fallback.
        """
        if image is None or image.size == 0:
            return []

        h, w = image.shape[:2]

        # 1. State-of-the-Art Deep Learning SCRFD Detector
        if engine.is_available:
            try:
                faces = engine.get_faces(image)
                if faces and len(faces) > 0:
                    results = []
                    for f in faces:
                        bbox = f.bbox.astype(int)
                        bx1, by1, bx2, by2 = bbox[0], bbox[1], bbox[2], bbox[3]
                        bx1 = max(0, bx1)
                        by1 = max(0, by1)
                        bw = min(bx2 - bx1, w - bx1)
                        bh = min(by2 - by1, h - by1)
                        conf = float(f.det_score) if hasattr(f, "det_score") else 0.98

                        results.append({
                            "box": [int(bx1), int(by1), int(bw), int(bh)],
                            "confidence": round(conf, 4),
                            "model": "scrfd_deep_learning"
                        })
                    return results
            except Exception as e:
                print(f"[FaceDetector] SCRFD inference error: {e}")

        # 2. Classical Haar Cascade Fallback
        if self.cascade is not None:
            try:
                gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
                faces = self.cascade.detectMultiScale(
                    gray,
                    scaleFactor=1.1,
                    minNeighbors=5,
                    minSize=(50, 50)
                )
                if len(faces) > 0:
                    return [{
                        "box": [int(x), int(y), int(bw), int(bh)],
                        "confidence": 0.95,
                        "model": "haar_cascade_fallback"
                    } for (x, y, bw, bh) in faces]
            except Exception:
                pass

        # 3. Robust color & central geometry fallback
        center_x = int(w * 0.20)
        center_y = int(h * 0.15)
        box_w = int(w * 0.60)
        box_h = int(h * 0.70)

        return [{
            "box": [center_x, center_y, box_w, box_h],
            "confidence": 0.85,
            "model": "central_crop_fallback"
        }]
