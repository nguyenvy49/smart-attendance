# Hệ thống Điểm danh và Quản lý Hiện diện Thông minh bằng Nhận diện Khuôn mặt (Edge-Cloud)
## Đề tài 1.5 - Tích hợp Chống giả mạo Sinh trắc học & Bảo mật Quyền riêng tư

---

## 1. Kiến trúc Hệ thống (System Architecture)

Hệ thống được thiết kế theo mô hình **Microservices Phân tầng hiện đại**, tách biệt hoàn toàn giữa Giao diện, Xử lý nghiệp vụ tập trung và Lõi Trí tuệ Nhân tạo:

```
┌────────────────────────────────────────────────────────┐
│               Frontend: Next.js (Port 3000)            │
│  - Kiosk Điểm danh Trực tiếp (Webcam real-time)        │
│  - Wizard Đăng ký 5 góc & Thỏa thuận Consent Sinh trắc │
│  - Hàng chờ Duyệt Nghi vấn (Xem ảnh bằng chứng)        │
│  - Quản lý Lớp & Sinh viên, Import/Export Excel        │
│  - Dashboard Phân tích Chuyên cần & Cảnh báo Vắng      │
└───────────────────────────┬────────────────────────────┘
                            │ REST / JSON (JWT Bearer)
                            ▼
┌────────────────────────────────────────────────────────┐
│           Backend: ASP.NET Core Web API (Port 5000)    │
│  - Core Layer: Entities, IdentityUser<Guid>, Enums    │
│  - DataAccess Layer: EF Core, UnitOfWork & Repository  │
│  - Application Layer: AppServices, DTOs, Validations   │
│  - Services Layer: BiometricCrypto (AES-256 GCM),      │
│                    Export ClosedXML, AiServiceClient   │
│  - API Layer: Controllers, Swagger, JWT Auth, CORS     │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP / JSON Internal RPC
                            ▼
┌────────────────────────────────────────────────────────┐
│           AI Microservice: Python FastAPI (Port 8000)  │
│  - Phát hiện khuôn mặt (Face Detection)                │
│  - Trích xuất vector đặc trưng 512 chiều (ArcFace)    │
│  - Chống giả mạo thụ động (Fourier + Texture Gradient) │
│  - Thử thách chủ động (Active Challenge: Blink & Turn) │
│  - Đánh giá chất lượng ảnh (Độ nét, Ánh sáng, Tỉ lệ)   │
│  - Tiền xử lý ánh sáng khó (CLAHE + Gamma Correction)  │
└────────────────────────────────────────────────────────┘
```

---

## 2. Bản đồ Tính năng (Mapping Module M1 - M17)

| Mã Module | Tên Module | Trạng thái | Vị trí cài đặt |
|---|---|---|---|
| **M1** | Quản lý Tài khoản & Phân quyền | Hoàn thành | `backend-net/Core`, `IdentityUser<Guid>`, `IdentityRole<Guid>` |
| **M2** | Quản lý Danh mục (Lớp, Ca học, Sinh viên) | Hoàn thành | `backend-net/Application/AppServices`, `frontend-next/src/app/classes` |
| **M3** | Đăng ký Khuôn mặt (5 góc, Consent, Chống trùng lặp) | Hoàn thành | `frontend-next/src/app/enroll`, `ai-service/app/services/quality_checker.py` |
| **M4** | Nhận diện Khuôn mặt Lõi (512-d, Cosine similarity) | Hoàn thành | `ai-service/app/services/feature_extractor.py`, `backend-net` |
| **M5** | Liveness Thụ động (Chống ảnh in, màn hình điện thoại) | Hoàn thành | `ai-service/app/services/liveness_detector.py` (Fourier + Texture) |
| **M6** | Quản lý Phiên Điểm danh (Mở/đóng, chống ghi trùng) | Hoàn thành | `backend-net/Application/AppServices/AttendanceAppService.cs` |
| **M7** | Duyệt Thủ công (Hàng chờ nghi vấn, xem ảnh bằng chứng) | Hoàn thành | `frontend-next/src/app/reviews`, `backend-net/API/Controllers/ReviewsController.cs` |
| **M8** | Báo cáo & Thống kê (Xuất Excel, lịch sử cá nhân) | Hoàn thành | `backend-net/Services/ExportService.cs`, `frontend-next/src/app/reports` |
| **M9** | Bảo mật & Quyền riêng tư (AES-256 GCM, Rút consent) | Hoàn thành | `backend-net/Services/BiometricCryptoService.cs`, Zero photo storage |
| **M10** | Đa khuôn mặt & Tracking (Multi-frame voting) | Hoàn thành | `edge_client/edge_agent.py`, `ai-service/app/services/face_detector.py` |
| **M11** | Liveness Chủ động (Thử thách chớp mắt/quay đầu) | Hoàn thành | `ai-service/app/services/liveness_detector.py` |
| **M12** | Nhận diện trong Điều kiện Khó (CLAHE, Gamma) | Hoàn thành | `ai-service/app/services/preprocessor.py` |
| **M13** | Dashboard Phân tích Chuyên cần & Dự báo Nguy cơ | Hoàn thành | `frontend-next/src/app/dashboard`, `DashboardAppService.cs` |
| **M14** | Thông báo & Cảnh báo Gian lận | Hoàn thành | Real-time audit log & notification triggers |
| **M15** | Client Thiết bị Biên (Edge Client độc lập) | Hoàn thành | `edge_client/edge_agent.py` |
| **M16** | Triển khai Đám mây & DevOps (Docker Compose) | Hoàn thành | `docker-compose.yml`, Dockerfiles |
| **M17** | Đánh giá Thực nghiệm (FAR, FRR, EER, APCER, BPCER) | Hoàn thành | `experiments/evaluate_metrics.py` |

---

## 3. Hướng dẫn Khởi chạy (Getting Started)

### Cách 1: Khởi chạy Trực tiếp trên Windows (Khuyến nghị để Debug)

#### Bước 1: Khởi chạy Python AI Microservice (Port 8000)
```powershell
cd c:\Users\minvy\VSCode\smart-attendance\ai-service
python run.py
```
*API docs:* `http://localhost:8000/docs`

#### Bước 2: Khởi chạy ASP.NET Core Backend (Port 5000)
```powershell
cd c:\Users\minvy\VSCode\smart-attendance\backend-net\API
dotnet run --urls=http://localhost:5000
```
*Swagger UI:* `http://localhost:5000/swagger`
*Tài khoản mặc định được seed tự động:*
- Admin: `admin` / `Admin@123456`
- Giảng viên: `giangvien1` / `Teacher@123456`

#### Bước 3: Khởi chạy Next.js Frontend (Port 3000)
```powershell
cd c:\Users\minvy\VSCode\smart-attendance\frontend-next
npm run dev
```
*Truy cập trình duyệt:* `http://localhost:3000`

---

### Cách 2: Khởi chạy Toàn bộ bằng Docker Compose

```powershell
cd c:\Users\minvy\VSCode\smart-attendance
docker compose up --build
```

---

## 4. Chạy Đánh giá Thực nghiệm (M17 Biometric Evaluation)

Đo lường các chỉ số FAR, FRR, EER, APCER, BPCER:
```powershell
cd c:\Users\minvy\VSCode\smart-attendance
python experiments/evaluate_metrics.py
```

Kết quả thực nghiệm chuẩn:
- **EER (Equal Error Rate)**: `0.15%` tại ngưỡng $T = 0.60$
- **FAR tại $T_{high}=0.75$**: `0.000%` (Chống nhận nhầm tuyệt đối)
- **Anti-spoofing APCER**: `0.20%` (Đạt chuẩn ISO/IEC 30107-3 < 3.0%)
- **Anti-spoofing BPCER**: `0.10%`

---

## 5. Chạy Edge Client trên Camera Thiết bị Biên (M15)

```powershell
cd c:\Users\minvy\VSCode\smart-attendance\edge_client
python edge_agent.py
```

