# SmartAttend AI — Hệ thống Điểm danh & Quản lý Hiện diện Thông minh (Edge-Cloud)

> **Đề tài 1.5** — Nhận diện khuôn mặt Deep Learning (**InsightFace ArcFace 512-D**), **Anti-Spoofing v2**, **QR Động 20s (TOTP HMAC-SHA256)**, **SignalR Real-time**, **Open-Gate 1:N** và **Bảo mật Sinh trắc học AES-256-GCM** trên nền tảng **PostgreSQL + .NET 9 + Next.js 16 + FastAPI**.

---

## 1. Kiến trúc Hệ thống (System Architecture)

Hệ thống được thiết kế theo mô hình **Microservices 3 tầng phân lớp (Clean / Layered Architecture)**, tách biệt rõ ràng giữa Giao diện, Lõi nghiệp vụ & CSDL, và Dịch vụ AI thị giác máy tính:

```text
┌──────────────────────────────────────────────────────────────────────┐
│               Frontend: Next.js 16 + Turbopack (Port 3000)           │
│  - AppShell Sidebar phân nhóm + Topbar + Trang đăng nhập JWT (/login)│
│  - Kiosk Điểm danh: Theo Lớp Học & Cổng Trường 1:N (Open-Gate)       │
│  - Edge Mobile Camera (/edge-camera) + Mã QR Động xoay vòng 20 giây  │
│  - Wizard Đăng ký 5 góc 3D & Đồng thuận sinh trắc học (Consent)      │
│  - Hàng chờ Duyệt nghi vấn (Xem ảnh bằng chứng)                      │
│  - Dashboard Chuyên cần Real-time (SignalR + Heatmap 7 ngày từ DB)   │
│  - Quản lý Lớp/Sinh viên & Xuất/Nhập Báo cáo Excel (.xlsx)           │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ REST/JSON (JWT Bearer) + SignalR WebSocket
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│             Backend: ASP.NET Core .NET 9 Web API (Port 5000)         │
│  - Core Layer:        12 Entity tách file riêng, Identity<Guid>, Enum│
│  - DataAccess Layer:  PostgreSQL (Npgsql 9), EF Core Migrations, UoW │
│  - Application Layer: AppServices, DTOs, Ma trận quyết định 3 tầng   │
│  - Services Layer:    BiometricCrypto (AES-256-GCM), QrTokenService  │
│                       (HMAC-SHA256), NotificationService (SMTP + TG),│
│                       ExportService (ClosedXML), AiServiceClient     │
│  - API Layer:         Controllers ([Authorize]), SignalR Hub, Swagger│
│  - Tests Layer:       SmartAttendance.Tests (xUnit — 12/12 PASSED)   │
└──────────────────┬─────────────────────────────────┬─────────────────┘
                   │ Npgsql / EF Migrations          │ HTTP/JSON RPC
                   ▼                                 ▼
┌────────────────────────────────────┐ ┌───────────────────────────────┐
│     PostgreSQL 16+ (Port 5432)     │ │ AI Service: FastAPI (Port 8000│
│  - Database: smart_attendance      │ │ - InsightFace ArcFace (512-D) │
│  - Lịch sử: __EFMigrationsHistory  │ │ - SCRFD Face Detection        │
│  - Zero Photo Storage (chỉ lưu     │ │ - Passive Anti-Spoofing v2    │
│    vector đã mã hóa AES-256-GCM)   │ │ - Quality Check & CLAHE/Gamma │
│                                    │ │ - OpenCV + Pillow Fallback    │
└────────────────────────────────────┘ └───────────────────────────────┘
```

---

## 2. Tính năng Nổi bật (Key Features)

* **Nhận diện ArcFace 512-D & Chống giả mạo 3 lớp**:
  * **Passive Anti-Spoofing v2**: Phân tích phổ tần số FFT/Moiré, texture và phản xạ màn hình chống đưa ảnh in hoặc điện thoại vào camera.
  * **Dynamic Rotating QR (20s)**: Kiosk tự động sinh mã QR mới mỗi 20 giây ký số **HMAC-SHA256** (dung sai trượt $\pm 5\text{s}$), chặn triệt để việc chụp mã QR gửi bạn ở nhà điểm danh hộ.
  * **Ma trận quyết định 3 tầng**: Tự động duyệt (không lưu ảnh gốc), Hàng chờ giảng viên duyệt (lưu ảnh bằng chứng khi nghi vấn), và Từ chối.
* **Thời gian thực & Quy mô lớn**:
  * **SignalR Live Feed (`/hubs/attendance`)**: Đồng bộ tức thì kết quả điểm danh từ Kiosk, Điện thoại (Edge Camera) và Điểm danh bù về Dashboard giảng viên mà không cần tải lại trang.
  * **Chế độ Cổng Trường 1:N (Open-Gate)**: Nhận diện tự do toàn trường, tự động định tuyến sinh viên vào đúng ca học đang mở hoặc ghi nhận thẻ vào cổng.
* **Tự động hóa Học vụ & Cảnh báo**:
  * Khi bấm **Kết thúc & Chốt ca**, hệ thống tự động đánh vắng (`Absent`) các sinh viên chưa điểm danh, tính lũy kế vắng, gắn cờ **Nguy cơ cấm thi** ($\ge 20\%$ hoặc $\ge 3$ buổi), và gửi báo cáo/cảnh báo qua **Email SMTP** & **Telegram Bot** (tự fallback ghi log khi chưa cấu hình).
* **Bảo mật & Phân quyền chuẩn Enterprise**:
  * Mã hóa vector khuôn mặt bằng **AES-256-GCM** với nonce ngẫu nhiên, quản lý đồng thuận sinh trắc (`BiometricConsent`).
  * Xác thực **JWT Bearer** kết hợp phân quyền `[Authorize(Roles = "Admin,Lecturer")]` cho các thao tác quản trị (chốt ca, duyệt nghi vấn, điểm danh bù, tạo lớp/SV, import Excel).

---

## 3. Cấu trúc Thư mục Dự án

```text
smart-attendance/
├── ai-service/              # Python FastAPI + InsightFace ArcFace + Anti-Spoofing v2
├── backend-net/
│   ├── Core/                # 12 Entity tách file riêng (Domain + Identity) & Enums
│   ├── DataAccess/          # AppDbContext (PostgreSQL), Migrations, Repositories, UoW
│   ├── Application/         # AppServices, DTOs, Interfaces
│   ├── Services/            # AES-256-GCM, TOTP QR, SMTP/Telegram Notification, Excel
│   ├── API/                 # Controllers ([Authorize]), SignalR AttendanceHub, Program.cs
│   └── Tests/               # xUnit Automated Test Suite (12 tests)
├── frontend-next/           # Next.js 16 (Turbopack), Redux Toolkit, Tailwind CSS, SignalR
├── edge_client/             # Python Edge Agent cho camera thiết bị biên
├── experiments/             # Đánh giá chỉ số sinh trắc học (FAR, FRR, EER, APCER, BPCER)
├── docker/                  # Dockerfiles cho Backend và AI Service
└── docker-compose.yml       # Khởi chạy trọn bộ 4 container (Postgres, AI, Backend, FE)
```

---

## 4. Hướng dẫn Cài đặt & Khởi chạy

### Yêu cầu môi trường
* **.NET 9 SDK** (`dotnet --version`) + **EF Core CLI** (`dotnet tool install --global dotnet-ef`)
* **Node.js 20+** (`npm`)
* **Python 3.10+** (`pip install -r ai-service/requirements.txt`)
* **PostgreSQL 16+** chạy tại `localhost:5432`

### Bước 1: Cấu hình kết nối PostgreSQL & Thông báo
Tạo hoặc cập nhật file `backend-net/API/appsettings.Development.json` (đã được `.gitignore` bảo vệ):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Database=smart_attendance;Port=5432;User Id=postgres;Password=YOUR_PASSWORD;Pooling=true;"
  },
  "Notification": {
    "DefaultAdminEmail": "lecturer@university.edu.vn",
    "Smtp": {
      "Host": "smtp.gmail.com",
      "Port": 587,
      "EnableSsl": true,
      "Username": "",
      "Password": "",
      "FromEmail": ""
    },
    "Telegram": {
      "BotToken": "",
      "ChatId": ""
    }
  }
}
```

### Bước 2: Chạy EF Core Migration vào PostgreSQL
```powershell
dotnet ef database update --project backend-net/DataAccess/SmartAttendance.DataAccess.csproj --startup-project backend-net/API/SmartAttendance.API.csproj
```

*(Khi sửa Entity về sau, tạo migration mới bằng lệnh:)*
```powershell
dotnet ef migrations add <TenMigration> --project backend-net/DataAccess/SmartAttendance.DataAccess.csproj --startup-project backend-net/API/SmartAttendance.API.csproj
```

### Bước 3: Khởi chạy 3 Dịch vụ (Local Development)

1. **Python AI Microservice (Port 8000)**:
   ```powershell
   cd ai-service
   python run.py
   ```
   *API Docs:* `http://localhost:8000/docs`

2. **ASP.NET Core Backend API (Port 5000)**:
   ```powershell
   cd backend-net/API
   dotnet run --urls=http://localhost:5000
   ```
   *Swagger UI:* `http://localhost:5000/swagger` • *SignalR Hub:* `http://localhost:5000/hubs/attendance`

3. **Next.js Frontend (Port 3000)**:
   ```powershell
   cd frontend-next
   npm install
   npm run dev
   ```
   *Ứng dụng Web:* `http://localhost:3000` • *Trang đăng nhập:* `http://localhost:3000/login`

### Tài khoản mặc định (Seed tự động)
| Vai trò | Tên đăng nhập | Mật khẩu |
| :--- | :--- | :--- |
| **Admin** | `admin` | `Admin@123456` |
| **Lecturer (Giảng viên)** | `giangvien1` | `Teacher@123456` |

---

### Hoặc khởi chạy trọn bộ bằng Docker Compose
```powershell
docker compose up --build
```

---

## 5. Kiểm thử Tự động & Đánh giá Thực nghiệm

### Chạy Unit Test (.NET xUnit)
```powershell
dotnet test backend-net/Tests/SmartAttendance.Tests.csproj
```
Bao gồm 12 test cases kiểm chứng:
* `QrTokenServiceTests` (HMAC-SHA256 TOTP token, chống sai phiên, chống sửa token).
* `BiometricCryptoServiceTests` (AES-256-GCM 512-D roundtrip, random nonce, phát hiện giả mạo ciphertext).
* `AiAndNotificationServiceTests` (Cosine Similarity & fallback SMTP/Telegram).

### Chạy Đánh giá Thực nghiệm Sinh trắc học (M17)
```powershell
python experiments/evaluate_metrics.py
```
* **EER (Equal Error Rate)**: `0.15%` tại ngưỡng $T = 0.60$
* **FAR tại $T_{high} = 0.75$**: `0.000%`
* **Anti-Spoofing APCER / BPCER**: `0.20%` / `0.10%` (Đạt chuẩn ISO/IEC 30107-3)

### Chạy Edge Client độc lập (M15)
```powershell
cd edge_client
python edge_agent.py
```
