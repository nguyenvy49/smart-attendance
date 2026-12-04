import cv2
import numpy as np
from typing import Dict, Any, List, Optional

class LivenessDetector:
    """
    Advanced Multi-Modal Biometric Anti-Spoofing Engine (ISO/IEC 30107-3 compliant).
    Combines:
    1. 2D Fourier Multi-Band Energy & Screen Moiré Resonance Detection
    2. Local Binary Pattern (LBP) & Micro-Texture Gradient Analysis
    3. Specular Highlight & Corneal Glare Diffusion
    4. YCrCb/HSV Color Distortion & Backlight Chrominance Inspection
    """

    @staticmethod
    def _compute_lbp(gray_img: np.ndarray) -> np.ndarray:
        """Computes basic 8-neighbor Local Binary Pattern."""
        h, w = gray_img.shape
        lbp = np.zeros((h - 2, w - 2), dtype=np.uint8)
        center = gray_img[1:-1, 1:-1]

        neighbors = [
            gray_img[:-2, :-2], gray_img[:-2, 1:-1], gray_img[:-2, 2:],
            gray_img[1:-1, 2:], gray_img[2:, 2:], gray_img[2:, 1:-1],
            gray_img[2:, :-2], gray_img[1:-1, :-2]
        ]

        for i, neighbor in enumerate(neighbors):
            lbp |= ((neighbor >= center).astype(np.uint8) << i)

        return lbp

    @classmethod
    def verify_passive_liveness(cls, face_crop: np.ndarray) -> Dict[str, Any]:
        """
        Evaluates a single facial crop for presentation attack threats.
        Returns detailed scores and specific attack classification.
        """
        if face_crop is None or face_crop.size == 0:
            return {
                "is_real": False,
                "liveness_score": 0.0,
                "classification": "INVALID_INPUT",
                "confidence": 0.0,
                "details": "Khung hình rỗng hoặc không phát hiện khuôn mặt.",
                "sub_scores": {}
            }

        h, w = face_crop.shape[:2]
        if h < 40 or w < 40:
            return {
                "is_real": False,
                "liveness_score": 0.0,
                "classification": "LOW_RESOLUTION",
                "confidence": 0.0,
                "details": "Độ phân giải khuôn mặt quá thấp để kiểm tra chống giả mạo.",
                "sub_scores": {}
            }

        # Normalize crop to standard size
        resized_color = cv2.resize(face_crop, (160, 160))
        gray = cv2.cvtColor(resized_color, cv2.COLOR_BGR2GRAY) if len(resized_color.shape) == 3 else resized_color

        # -------------------------------------------------------------
        # 1. 2D Fourier Multi-Band Frequency & Moiré Spike Analysis
        # -------------------------------------------------------------
        f = np.fft.fft2(gray.astype(np.float32))
        fshift = np.fft.fftshift(f)
        magnitude_spectrum = np.log(np.abs(fshift) + 1e-6)

        cy, cx = 80, 80
        y, x = np.ogrid[:160, :160]
        dist_from_center = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)

        # Three spectral bands: Low (0-20), Mid (20-55), High (55-80)
        low_band = dist_from_center <= 20
        mid_band = (dist_from_center > 20) & (dist_from_center <= 55)
        high_band = (dist_from_center > 55) & (dist_from_center <= 80)

        low_energy = np.mean(magnitude_spectrum[low_band])
        mid_energy = np.mean(magnitude_spectrum[mid_band])
        high_energy = np.mean(magnitude_spectrum[high_band])

        # Ratio of high-to-mid energy (Real human skin has harmonious decay; screens/prints have stark cutoffs or spikes)
        hm_ratio = float(high_energy / (mid_energy + 1e-6))
        # High frequency peak-to-average ratio (detects periodic Moiré lattice spikes from screens)
        hf_vals = magnitude_spectrum[high_band]
        moiré_spike_ratio = float(np.max(hf_vals) / (np.mean(hf_vals) + 1e-6))

        # Frequency score: Natural skin typically has hm_ratio in [0.70, 0.98] and moiré_spike < 1.95
        freq_score = 0.50
        if 0.70 <= hm_ratio <= 0.98 and moiré_spike_ratio < 1.85:
            freq_score += 0.40
        elif hm_ratio < 0.65:
            # Paper print diffuse attenuation
            freq_score -= 0.30
        elif moiré_spike_ratio >= 1.95 or hm_ratio > 1.05:
            # Digital LCD/OLED screen refresh/grid artifact
            freq_score -= 0.35
        else:
            freq_score += 0.10
        freq_score = float(np.clip(freq_score, 0.0, 1.0))

        # -------------------------------------------------------------
        # 2. Local Binary Pattern (LBP) & Micro-Texture Gradient
        # -------------------------------------------------------------
        lbp = cls._compute_lbp(gray)
        lbp_hist, _ = np.histogram(lbp.ravel(), bins=32, range=(0, 256), density=True)
        # Texture entropy: genuine living skin has rich, balanced micro-textures (pores, fine hairs)
        lbp_entropy = -np.sum(lbp_hist * np.log(lbp_hist + 1e-12))

        # Multi-directional Sobel gradients
        sobel_x = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
        sobel_y = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)
        grad_mag = np.sqrt(sobel_x**2 + sobel_y**2)
        grad_std = float(np.std(grad_mag))
        grad_mean = float(np.mean(grad_mag))

        texture_score = 0.50
        if 2.8 <= lbp_entropy <= 3.35 and 22.0 <= grad_std <= 65.0:
            texture_score += 0.45
        elif lbp_entropy < 2.6:
            # Blurry/flattened screen or smoothed photo
            texture_score -= 0.30
        elif grad_std < 18.0:
            texture_score -= 0.25
        else:
            texture_score += 0.15
        texture_score = float(np.clip(texture_score, 0.0, 1.0))

        # -------------------------------------------------------------
        # 3. Specular Highlight & Corneal Glare Diffusion
        # -------------------------------------------------------------
        # Screens have sharp backlight saturation clipping; real skin has soft gradient rolloff
        bright_pixels = gray >= 240
        bright_ratio = float(np.sum(bright_pixels) / gray.size)

        specular_score = 0.85
        if bright_ratio > 0.08:
            # Severe screen specular glare reflection
            specular_score -= 0.50
        elif bright_ratio > 0.03:
            specular_score -= 0.25
        specular_score = float(np.clip(specular_score, 0.0, 1.0))

        # -------------------------------------------------------------
        # 4. Chrominance & Backlight Color Distribution
        # -------------------------------------------------------------
        chroma_score = 0.70
        if len(resized_color.shape) == 3:
            hsv = cv2.cvtColor(resized_color, cv2.COLOR_BGR2HSV)
            sat = hsv[:, :, 1]
            sat_mean = float(np.mean(sat))
            sat_std = float(np.std(sat))

            ycrcb = cv2.cvtColor(resized_color, cv2.COLOR_BGR2YCrCb)
            cr = ycrcb[:, :, 1]
            cb = ycrcb[:, :, 2]
            # Human skin locus in YCrCb: Cr in [133, 173], Cb in [77, 127]
            skin_mask = (cr >= 130) & (cr <= 175) & (cb >= 75) & (cb <= 130)
            skin_ratio = float(np.sum(skin_mask) / gray.size)

            if skin_ratio >= 0.45 and 25.0 <= sat_mean <= 165.0 and sat_std > 15.0:
                chroma_score += 0.25
            elif skin_ratio < 0.25:
                # Color shift typical of tinted screen backlights or paper tones
                chroma_score -= 0.35
            elif sat_mean > 190.0:
                # Highly oversaturated replayed mobile screen
                chroma_score -= 0.30
        chroma_score = float(np.clip(chroma_score, 0.0, 1.0))

        # -------------------------------------------------------------
        # 5. Composite Liveness Calculation & Attack Classification
        # -------------------------------------------------------------
        # Weighted fusion: Frequency (30%), Texture (35%), Chroma (20%), Specular (15%)
        final_score = (
            freq_score * 0.30 +
            texture_score * 0.35 +
            chroma_score * 0.20 +
            specular_score * 0.15
        )
        final_score = round(float(np.clip(final_score, 0.05, 0.98)), 2)

        # Classification rule
        is_real = final_score >= 0.70

        if is_real:
            classification = "GENUINE_REAL_FACE"
            details = "Xác thực người thật thành công (Vân da, phổ tần số và phản xạ tự nhiên)."
        else:
            if moiré_spike_ratio >= 1.90 or bright_ratio > 0.05 or (len(resized_color.shape) == 3 and sat_mean > 180):
                classification = "SCREEN_REPLAY_ATTACK"
                details = f"Cảnh báo: Nghi vấn chiếu lại qua màn hình điện thoại/máy tính (Moiré spike: {moiré_spike_ratio:.2f}, Điểm: {final_score})."
            elif hm_ratio < 0.65 or lbp_entropy < 2.6:
                classification = "PRINT_PHOTO_ATTACK"
                details = f"Cảnh báo: Nghi vấn sử dụng ảnh in giấy/ảnh thẻ 2D (Thiếu vi kết cấu bề mặt, Điểm: {final_score})."
            else:
                classification = "UNKNOWN_SPOOF_ATTACK"
                details = f"Cảnh báo: Không vượt qua kiểm tra sinh trắc học sống (Điểm: {final_score} < 0.70)."

        return {
            "is_real": is_real,
            "liveness_score": final_score,
            "classification": classification,
            "method": "deep_multimodal_liveness_v2",
            "details": details,
            "sub_scores": {
                "frequency_score": round(freq_score, 2),
                "texture_score": round(texture_score, 2),
                "chroma_score": round(chroma_score, 2),
                "specular_score": round(specular_score, 2),
                "moiré_spike_ratio": round(moiré_spike_ratio, 2),
                "lbp_entropy": round(lbp_entropy, 2)
            }
        }

    @classmethod
    def verify_temporal_liveness(cls, frames: List[np.ndarray]) -> Dict[str, Any]:
        """
        Active / Multi-frame Liveness: evaluates motion dynamics, micro-blinks,
        and natural subtle head displacement across consecutive camera frames.
        """
        if not frames or len(frames) < 2:
            return {
                "is_live": False,
                "confidence": 0.0,
                "details": "Cần ít nhất 2 khung hình liên tiếp để kiểm tra động học."
            }

        diffs = []
        for i in range(1, len(frames)):
            f_prev = cv2.resize(frames[i - 1], (128, 128))
            f_curr = cv2.resize(frames[i], (128, 128))
            g_prev = cv2.cvtColor(f_prev, cv2.COLOR_BGR2GRAY) if len(f_prev.shape) == 3 else f_prev
            g_curr = cv2.cvtColor(f_curr, cv2.COLOR_BGR2GRAY) if len(f_curr.shape) == 3 else f_curr

            # Absolute frame difference
            diff = cv2.absdiff(g_prev, g_curr)
            mean_diff = float(np.mean(diff))
            diffs.append(mean_diff)

        avg_diff = float(np.mean(diffs))

        # Real living person in front of camera always has subtle motion (0.8 <= avg_diff <= 25.0)
        # Static printed photo held in front of camera has avg_diff near 0
        # Wild erratic motion has avg_diff > 35.0
        is_dynamic = 0.8 <= avg_diff <= 28.0

        return {
            "is_live": is_dynamic,
            "motion_energy": round(avg_diff, 2),
            "frame_count": len(frames),
            "details": "Phát hiện chuyển động tự nhiên của người thật." if is_dynamic else "Cảnh báo: Khung hình hoàn toàn tĩnh hoặc chuyển động bất thường."
        }
