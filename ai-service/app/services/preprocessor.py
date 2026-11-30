import cv2
import numpy as np

class ImagePreprocessor:
    @staticmethod
    def adjust_gamma(image: np.ndarray, gamma: float = 1.2) -> np.ndarray:
        """Apply gamma correction to enhance dark or overly bright images."""
        inv_gamma = 1.0 / gamma
        table = np.array([((i / 255.0) ** inv_gamma) * 255 for i in np.arange(0, 256)]).astype("uint8")
        return cv2.LUT(image, table)

    @staticmethod
    def apply_clahe(image: np.ndarray) -> np.ndarray:
        """Apply Contrast Limited Adaptive Histogram Equalization in LAB color space."""
        if len(image.shape) == 2:
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
            return clahe.apply(image)

        lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        cl = clahe.apply(l)
        limg = cv2.merge((cl, a, b))
        return cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)

    @staticmethod
    def enhance_for_recognition(image: np.ndarray) -> np.ndarray:
        """Complete preprocessing pipeline for low or harsh illumination conditions."""
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
        mean_brightness = np.mean(gray)

        enhanced = image.copy()
        if mean_brightness < 70:
            # Low light enhancement
            enhanced = ImagePreprocessor.adjust_gamma(enhanced, gamma=1.5)
            enhanced = ImagePreprocessor.apply_clahe(enhanced)
        elif mean_brightness > 200:
            # Harsh glare reduction
            enhanced = ImagePreprocessor.adjust_gamma(enhanced, gamma=0.8)

        return enhanced

