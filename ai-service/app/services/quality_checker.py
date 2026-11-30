import cv2
import numpy as np
from typing import Dict, Any

class QualityChecker:
    MIN_FACE_WIDTH = 80
    MIN_FACE_HEIGHT = 80
    MIN_SHARPNESS_VAR = 80.0
    MIN_BRIGHTNESS = 60.0
    MAX_BRIGHTNESS = 215.0

    @staticmethod
    def assess_face_quality(image: np.ndarray, face_box: tuple = None) -> Dict[str, Any]:
        """
        Evaluates face crop quality:
        - Sharpness: Laplacian variance
        - Brightness: Mean intensity
        - Resolution: Bounding box dimensions
        """
        if face_box is not None:
            x, y, w, h = face_box
            h_img, w_img = image.shape[:2]
            x, y = max(0, x), max(0, y)
            w, h = min(w, w_img - x), min(h, h_img - y)
            face_crop = image[y:y+h, x:x+w]
        else:
            face_crop = image
            h, w = image.shape[:2]

        if face_crop.size == 0 or w < 10 or h < 10:
            return {
                "passed": False,
                "sharpness": 0.0,
                "brightness": 0.0,
                "face_detected": False,
                "face_count": 0,
                "message": "Không tìm thấy vùng khuôn mặt hợp lệ."
            }

        gray = cv2.cvtColor(face_crop, cv2.COLOR_BGR2GRAY) if len(face_crop.shape) == 3 else face_crop

        # 1. Sharpness calculation (Laplacian variance)
        laplacian = cv2.Laplacian(gray, cv2.CV_64F)
        sharpness = float(laplacian.var())

        # 2. Brightness evaluation
        brightness = float(np.mean(gray))

        # 3. Size check
        size_passed = (w >= QualityChecker.MIN_FACE_WIDTH and h >= QualityChecker.MIN_FACE_HEIGHT)
        sharpness_passed = sharpness >= QualityChecker.MIN_SHARPNESS_VAR
        brightness_passed = (QualityChecker.MIN_BRIGHTNESS <= brightness <= QualityChecker.MAX_BRIGHTNESS)

        passed = size_passed and sharpness_passed and brightness_passed

        reasons = []
        if not size_passed:
            reasons.append(f"Khuôn mặt quá nhỏ ({w}x{h}px < {QualityChecker.MIN_FACE_WIDTH}x{QualityChecker.MIN_FACE_HEIGHT}px)")
        if not sharpness_passed:
            reasons.append(f"Ảnh bị mờ nhòe (Độ nét {sharpness:.1f} < {QualityChecker.MIN_SHARPNESS_VAR})")
        if not brightness_passed:
            if brightness < QualityChecker.MIN_BRIGHTNESS:
                reasons.append(f"Ảnh quá tối (Độ sáng {brightness:.1f})")
            else:
                reasons.append(f"Ảnh bị lóa sáng (Độ sáng {brightness:.1f})")

        return {
            "passed": passed,
            "sharpness": round(sharpness, 1),
            "brightness": round(brightness, 1),
            "face_detected": True,
            "face_count": 1,
            "message": "Ảnh đạt chuẩn chất lượng." if passed else " ; ".join(reasons)
        }

