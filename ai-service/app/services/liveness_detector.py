import cv2
import numpy as np
from typing import Dict, Any

class LivenessDetector:
    @staticmethod
    def verify_passive_liveness(face_crop: np.ndarray) -> Dict[str, Any]:
        """
        Passive Anti-Spoofing using Fourier frequency analysis + Texture gradient:
        - Printed photos lack high-frequency specular skin reflections.
        - Digital screens present periodic high-frequency moiré patterns or distinct cutoffs.
        Returns score in [0.0, 1.0], genuine face >= 0.70.
        """
        if face_crop is None or face_crop.size == 0:
            return {"is_real": False, "liveness_score": 0.0, "details": "Khung hình rỗng"}

        gray = cv2.cvtColor(face_crop, cv2.COLOR_BGR2GRAY) if len(face_crop.shape) == 3 else face_crop
        resized = cv2.resize(gray, (160, 160))

        # 1. 2D Discrete Fourier Transform (FFT) analysis
        f = np.fft.fft2(resized)
        fshift = np.fft.fftshift(f)
        magnitude_spectrum = 20 * np.log(np.abs(fshift) + 1e-9)

        # High frequency energy ratio
        center_y, center_x = 80, 80
        radius_low = 25
        radius_high = 65

        y, x = np.ogrid[:160, :160]
        dist_from_center = np.sqrt((x - center_x) ** 2 + (y - center_y) ** 2)

        high_freq_mask = (dist_from_center > radius_low) & (dist_from_center <= radius_high)
        high_freq_energy = np.mean(magnitude_spectrum[high_freq_mask])
        total_energy = np.mean(magnitude_spectrum)
        hf_ratio = high_freq_energy / (total_energy + 1e-6)

        # 2. Local texture gradient analysis
        sobelx = cv2.Sobel(resized, cv2.CV_64F, 1, 0, ksize=3)
        sobely = cv2.Sobel(resized, cv2.CV_64F, 0, 1, ksize=3)
        gradient_magnitude = np.sqrt(sobelx**2 + sobely**2)
        grad_std = float(np.std(gradient_magnitude))

        # 3. Color chromaticity dispersion (replayed screens have unnatural saturation spikes)
        if len(face_crop.shape) == 3:
            hsv = cv2.cvtColor(face_crop, cv2.COLOR_BGR2HSV)
            sat = hsv[:, :, 1]
            sat_mean = float(np.mean(sat))
            sat_penalty = 0.0 if (20 <= sat_mean <= 170) else 0.25
        else:
            sat_penalty = 0.0

        # Combine heuristic weights
        # Natural human skin has steady mid-high frequency ratio around 0.95 - 1.25 and healthy gradient std > 25
        score = 0.50
        if 0.90 <= hf_ratio <= 1.30:
            score += 0.25
        elif hf_ratio > 1.45:
            # Likely screen moiré pattern noise
            score -= 0.20

        if grad_std > 22.0:
            score += 0.20
        else:
            score -= 0.15

        score -= sat_penalty
        score = float(np.clip(score, 0.05, 0.98))

        is_real = score >= 0.70
        details = (
            "Live face verified (Natural texture & spectrum)"
            if is_real
            else f"Nghi vấn giả mạo (Điểm chống giả mạo: {score:.2f} < 0.70)"
        )

        return {
            "is_real": is_real,
            "liveness_score": round(score, 2),
            "method": "fourier_texture_hybrid",
            "details": details
        }

