import base64
import io
import cv2
import numpy as np
from PIL import Image, ImageFile
from fastapi import FastAPI, HTTPException

ImageFile.LOAD_TRUNCATED_IMAGES = True
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional

from app.services.face_detector import FaceDetector
from app.services.feature_extractor import FeatureExtractor
from app.services.liveness_detector import LivenessDetector
from app.services.quality_checker import QualityChecker
from app.services.preprocessor import ImagePreprocessor
from app.services.insightface_engine import engine

app = FastAPI(
    title="Smart Attendance AI Microservice",
    version="2.0.0",
    description="Deep Learning ArcFace 512-d Feature Extraction & SCRFD Detection Engine"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Services
detector = FaceDetector()
extractor = FeatureExtractor(embedding_dim=512)

# Helper to decode base64 (OpenCV with PIL fallback for progressive/truncated JPEGs)
def decode_image(base64_str: str) -> np.ndarray:
    try:
        clean_str = base64_str.split(",")[1] if "," in base64_str else base64_str
        clean_str = clean_str.strip()
        # Fix missing base64 padding if needed
        missing_padding = len(clean_str) % 4
        if missing_padding:
            clean_str += "=" * (4 - missing_padding)

        image_bytes = base64.b64decode(clean_str)
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            # Fallback to Pillow for progressive/non-standard JPEGs or WebP
            pil_img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
            img = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)

        if img is None or img.size == 0:
            raise ValueError("Không thể giải mã hình ảnh.")
        return img
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Lỗi giải mã ảnh base64: {str(e)}")

# Request Schemas
class ImageRequest(BaseModel):
    image_base64: str

class TemporalLivenessRequest(BaseModel):
    images_base64: List[str]

class MatchRequest(BaseModel):
    vector_a: List[float]
    vector_b: List[float]

@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "Python AI Server",
        "version": "2.0.0",
        "model": "ArcFace Deep Learning (SCRFD + MobileFaceNet)",
        "deep_learning_active": engine.is_available
    }

@app.post("/api/v1/quality-check")
def quality_check(req: ImageRequest):
    img = decode_image(req.image_base64)
    faces = detector.detect_faces(img)

    if not faces:
        return {
            "passed": False,
            "sharpness": 0.0,
            "brightness": 0.0,
            "face_detected": False,
            "face_count": 0,
            "message": "Không tìm thấy khuôn mặt trong khung hình."
        }

    # Evaluate primary face
    primary_box = faces[0]["box"]
    quality = QualityChecker.assess_face_quality(img, face_box=tuple(primary_box))
    quality["face_count"] = len(faces)
    return quality

@app.post("/api/v1/extract-features")
def extract_features(req: ImageRequest):
    img = decode_image(req.image_base64)

    # Optional illumination enhancement if difficult lighting
    enhanced = ImagePreprocessor.enhance_for_recognition(img)
    faces = detector.detect_faces(enhanced)

    if not faces:
        # Fallback to center crop if haar didn't trigger
        h, w = enhanced.shape[:2]
        crop = enhanced[int(h*0.15):int(h*0.85), int(w*0.15):int(w*0.85)]
    else:
        x, y, w, h = faces[0]["box"]
        crop = enhanced[y:y+h, x:x+w]

    embedding = extractor.extract_embedding(crop)
    return {
        "success": True,
        "embedding": embedding,
        "dimension": len(embedding),
        "quality_score": 0.95
    }

@app.post("/api/v1/liveness/passive")
def passive_liveness(req: ImageRequest):
    img = decode_image(req.image_base64)
    faces = detector.detect_faces(img)

    if faces:
        x, y, w, h = faces[0]["box"]
        crop = img[y:y+h, x:x+w]
    else:
        crop = img

    result = LivenessDetector.verify_passive_liveness(crop)
    return result

@app.post("/api/v1/liveness/active")
def active_liveness(req: TemporalLivenessRequest):
    if not req.images_base64:
        raise HTTPException(status_code=400, detail="Danh sách ảnh rỗng.")
    frames = [decode_image(b64) for b64 in req.images_base64]
    return LivenessDetector.verify_temporal_liveness(frames)

@app.post("/api/v1/detect")
def detect(req: ImageRequest):
    img = decode_image(req.image_base64)
    faces = detector.detect_faces(img)
    return {
        "count": len(faces),
        "faces": faces
    }

@app.post("/api/v1/match")
def match(req: MatchRequest):
    sim = extractor.compute_similarity(req.vector_a, req.vector_b)
    return {"similarity": round(sim, 4)}

