# BÁO CÁO ĐỒ ÁN / DỰ ÁN CHUYÊN NGÀNH

## ĐỀ TÀI 1.5: XÂY DỰNG HỆ THỐNG ĐIỂM DANH VÀ QUẢN LÝ HIỆN DIỆN THÔNG MINH BẰNG NHẬN DIỆN KHUÔN MẶT TÍCH HỢP CHỐNG GIẢ MẠO SINH TRẮC HỌC (EDGE–CLOUD)

---

## MỤC LỤC

1. [Chương 1: Tổng quan Đề tài](#chương-1-tổng-quan-đề-tài)
2. [Chương 2: Cơ sở Lý thuyết và Công nghệ Sử dụng](#chương-2-cơ-sở-lý-thuyết-và-công-nghệ-sử-dụng)
3. [Chương 3: Phân tích và Thiết kế Hệ thống](#chương-3-phân-tích-và-thiết-kế-hệ-thống)
4. [Chương 4: Triển khai và Cài đặt Hệ thống](#chương-4-triển-khai-và-cài-đặt-hệ-thống)
5. [Chương 5: Kiểm thử và Đánh giá Thực nghiệm](#chương-5-kiểm-thử-và-đánh-giá-thực-nghiệm)
6. [Chương 6: Kết luận và Hướng phát triển](#chương-6-kết-luận-và-hướng-phát-triển)

---

## CHƯƠNG 1: TỔNG QUAN ĐỀ TÀI

### 1.1. Đặt vấn đề & Lý do chọn đề tài
Trong môi trường giáo dục đại học và doanh nghiệp hiện đại, công tác điểm danh truyền thống (gọi tên thủ công, ký giấy hoặc quét mã QR tĩnh) bộc lộ nhiều hạn chế nghiêm trọng:
* **Tốn thời gian giảng dạy:** Với lớp học đông từ 60–150 sinh viên, việc gọi tên thủ công tiêu tốn 10–15 phút mỗi buổi.
* **Dễ phát sinh gian lận điểm danh hộ:** Ký thay, chụp ảnh mã QR tĩnh gửi qua mạng xã hội cho bạn ở nhà tự điểm danh, hoặc dùng ảnh/video trên điện thoại để đánh lừa các hệ thống nhận diện khuôn mặt cơ bản không có kiểm tra thực thể sống (Liveness).
* **Thiếu cập nhật thời gian thực & khó cảnh báo sớm:** Giảng viên khó theo dõi ngay tỷ lệ chuyên cần theo tuần và phát hiện kịp thời sinh viên có nguy cơ bị cấm thi do vắng học quá quy định ($\ge 20\%$).
* **Rủi ro quyền riêng tư dữ liệu sinh trắc học:** Việc lưu trữ trực tiếp ảnh khuôn mặt thô của người học dễ gây lộ lọt dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP.

Xuất phát từ các bài toán thực tế trên, đề tài xây dựng **SmartAttend AI** — một hệ thống điểm danh thông minh theo kiến trúc **Edge–Cloud** tích hợp **Deep Learning ArcFace**, **Chống giả mạo 3 lớp**, **SignalR thời gian thực** và **Mã hóa sinh trắc học AES-256-GCM**.

### 1.2. Mục tiêu của dự án
1. Xây dựng hệ thống điểm danh khuôn mặt độ chính xác cao sử dụng mô hình Deep Learning **InsightFace (SCRFD + ArcFace 512 chiều)**.
2. Triển khai cơ chế **chống gian lận 3 lớp (Defense-in-Depth)**: Chống ảnh/màn hình (Passive Anti-Spoofing v2) + Chống điểm danh hộ từ xa (Mã QR động xoay vòng 20 giây ký HMAC-SHA256) + Ma trận quyết định 3 tầng.
3. Bảo vệ tuyệt đối quyền riêng tư người học với nguyên tắc **Zero Face Photo Storage** (không lưu ảnh gốc, chỉ lưu vector đặc trưng đã mã hóa AES-256-GCM kèm quản lý đồng thuận `BiometricConsent`).
4. Cung cấp trải nghiệm vận hành thời gian thực (**SignalR WebSocket**), hỗ trợ cả **Theo Lớp Học** lẫn **Cổng Trường 1:N (Open-Gate)**, tự động chốt ca đánh vắng, cảnh báo nguy cơ cấm thi qua **Email SMTP / Telegram Bot** và xuất/nhập báo cáo **Excel (.xlsx)**.
5. Quản lý cơ sở dữ liệu bài bản trên **PostgreSQL** với **EF Core Migrations** và kiểm chứng chất lượng bằng bộ **Unit Test (xUnit)**.

### 1.3. Phạm vi & Đối tượng sử dụng
* **Quản trị viên (Admin):** Quản lý danh mục lớp học, ca học, sinh viên, import/export Excel, giám sát toàn hệ thống và nhật ký kiểm toán (`AuditLog`).
* **Giảng viên (Lecturer):** Mở/đóng phiên điểm danh, vận hành Kiosk / QR động, duyệt các trường hợp nghi vấn (`PendingReview`), điểm danh bù thủ công, xem Dashboard phân tích và gửi cảnh báo học vụ.
* **Sinh viên (Student):** Thực hiện đồng thuận sinh trắc học, đăng ký khuôn mặt 5 góc 3D, điểm danh trực tiếp tại Kiosk/Cổng trường hoặc qua Camera điện thoại (Edge Mobile) sau khi quét mã QR động tại lớp.

---

## CHƯƠNG 2: CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ SỬ DỤNG

### 2.1. Nhận diện Khuôn mặt Deep Learning (InsightFace: SCRFD & ArcFace)
* **Phát hiện khuôn mặt (SCRFD):** Định vị chính xác bounding box và 5 điểm mốc khuôn mặt (2 mắt, mũi, 2 khóe miệng) trong điều kiện ánh sáng phức tạp, tốc độ cao trên CPU/Edge.
* **Trích xuất đặc trưng (ArcFace 512-D):** Biến đổi khuôn mặt đã căn chỉnh thành vector đặc trưng chuẩn hóa $v \in \mathbb{R}^{512}$ với hàm mất mát Additive Angular Margin Loss giúp tăng khoảng cách giữa các danh tính khác nhau.
* **Độ đo tương đồng Cosine Similarity:** So khớp vector đầu vào $A$ với các vector đa góc đã đăng ký $B$ của sinh viên:
  $$\text{CosineSimilarity}(A, B) = \frac{A \cdot B}{\|A\| \|B\|} = \frac{\sum_{i=1}^{512} A_i B_i}{\sqrt{\sum_{i=1}^{512} A_i^2} \sqrt{\sum_{i=1}^{512} B_i^2}}$$

### 2.2. Chống giả mạo Sinh trắc học Thụ động (Passive Anti-Spoofing v2)
Để ngăn chặn tấn công trình chiếu (Presentation Attacks như ảnh in giấy, màn hình điện thoại/iPad), hệ thống kết hợp nhiều đặc trưng phân tích ảnh thụ động:
* **Phân tích phổ tần số 2D FFT (Fourier Transform):** Phát hiện vân sọc Moiré và mẫu nhiễu tần số cao đặc trưng của lưới điểm ảnh màn hình LCD/OLED.
* **Độ sắc nét & Gradient bề mặt (Laplacian / Texture):** Phân biệt chiều sâu vi cấu trúc da thật với bề mặt phẳng của ảnh in.
* **Phân tích không gian màu (HSV/YCrCb) & Phản xạ ánh sáng (Specular Reflection):** Phát hiện vùng chói bất thường do kính màn hình hoặc giấy bóng.

### 2.3. Bảo mật Sinh trắc học & Chống điểm danh hộ
* **Mã hóa AES-256-GCM:** Mỗi vector 512 chiều (`float[512]`) được mã hóa bằng thuật toán đối xứng có xác thực (AEAD) sử dụng khóa 256-bit và **Nonce 12-byte ngẫu nhiên** cho từng bản ghi, đảm bảo ngay cả cùng một khuôn mặt mã hóa hai lần cũng tạo ra ciphertext khác nhau và phát hiện ngay mọi hành vi sửa đổi dữ liệu (`Authentication Tag 16-byte`).
* **Mã QR Động TOTP HMAC-SHA256:** Token QR chứa `SessionId`, `Timestamp`, `Nonce` và chữ ký `HMAC-SHA256`, xoay vòng tự động mỗi **20 giây** (dung sai trượt $\pm 5\text{s}$). Bất kỳ ảnh chụp mã QR nào gửi ra ngoài lớp học sẽ hết hiệu lực ngay lập tức.
* **Xác thực & Phân quyền JWT (HS256):** Tích hợp ASP.NET Core Identity với khóa chính `Guid` và phân quyền theo vai trò `[Authorize(Roles = "Admin,Lecturer")]`.

### 2.4. Kiến trúc Công nghệ (Tech Stack)
| Thành phần | Công nghệ sử dụng | Vai trò chính |
| :--- | :--- | :--- |
| **Frontend** | Next.js 16 (App Router, Turbopack), TypeScript, Redux Toolkit, Tailwind CSS, `@microsoft/signalr` | Giao diện AppShell hiện đại, Kiosk, Edge Camera, Đăng ký 5 góc, Dashboard Real-time |
| **Backend** | ASP.NET Core .NET 9 Web API, SignalR Hub, EF Core 9, ClosedXML, Swagger | Xử lý nghiệp vụ phân tầng, phân quyền JWT, mã hóa AES-256-GCM, xuất Excel, gửi SMTP/Telegram |
| **AI Service** | Python 3, FastAPI, InsightFace (ArcFace/SCRFD), OpenCV, Pillow, NumPy | Phát hiện khuôn mặt, trích xuất vector 512-D, Anti-Spoofing v2, kiểm tra chất lượng ảnh |
| **Database** | PostgreSQL 16+ (Npgsql 9), EF Core Migrations (`__EFMigrationsHistory`) | Lưu trữ quan hệ toàn bộ dữ liệu học vụ, sinh trắc học mã hóa và nhật ký điểm danh |
| **Testing & DevOps** | xUnit (.NET 9), Docker & Docker Compose | Kiểm thử tự động 12 test cases và đóng gói triển khai 4 container |

---

## CHƯƠNG 3: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

### 3.1. Kiến trúc Tổng thể Hệ thống

```mermaid
flowchart LR
    subgraph Client["Tầng Giao diện (Next.js 16 - Port 3000)"]
        UI_Kiosk["Kiosk Điểm danh (Lớp học / 1:N)"]
        UI_Mobile["Edge Camera Mobile (Quét QR 20s)"]
        UI_Dash["Dashboard & Quản trị (JWT Auth)"]
    end

    subgraph Backend["Tầng Nghiệp vụ (.NET 9 Web API - Port 5000)"]
        API["REST Controllers + [Authorize]"]
        Hub["SignalR Hub (/hubs/attendance)"]
        App["Application Services (3-Tier Decision)"]
        Svc["Services: AES-256-GCM, TOTP QR, SMTP/TG, Excel"]
    end

    subgraph AI["Tầng AI (Python FastAPI - Port 8000)"]
        Det["SCRFD Face Detector + Quality"]
        Emb["ArcFace 512-D Extractor"]
        Live["Passive Anti-Spoofing v2"]
    end

    subgraph DB["Cơ sở dữ liệu (PostgreSQL - Port 5432)"]
        PG[("smart_attendance\n16 bảng + __EFMigrationsHistory")]
    end

    UI_Kiosk -->|REST + WebSocket| API
    UI_Mobile -->|REST + QR Token| API
    UI_Dash -->|REST JWT| API
    Hub -.->|Push Real-time| UI_Kiosk
    Hub -.->|Push Real-time| UI_Dash
    API --> App
    App --> Svc
    App --> PG
    Svc -->|Internal HTTP| Det
    Svc -->|Internal HTTP| Emb
    Svc -->|Internal HTTP| Live
```

### 3.2. Luồng Điểm danh Chống gian lận 3 lớp (Sequence Diagram)

```mermaid
sequenceDiagram
    actor SV as Sinh viên
    participant FE as Kiosk / Edge Mobile
    participant BE as Backend (.NET 9)
    participant AI as AI Service (FastAPI)
    participant DB as PostgreSQL
    participant HUB as SignalR Hub

    Note over FE,BE: Nếu điểm danh qua Mobile, kiểm tra Dynamic QR (HMAC-SHA256, 20s)
    SV->>FE: Đưa khuôn mặt vào camera
    FE->>BE: POST /api/attendance/frame (imageBase64, sessionId, qrToken?)
    BE->>BE: Xác thực QrToken (nếu có) — Từ chối nếu hết hạn > 25s
    BE->>AI: POST /api/v1/liveness/passive
    AI-->>BE: LivenessScore + IsReal
    BE->>AI: POST /api/v1/extract-features
    AI-->>BE: Probe Embedding (512-D)
    BE->>DB: Lấy danh sách sinh viên có BiometricConsent & Active
    BE->>BE: Giải mã AES-256-GCM & tính Cosine Similarity đa góc
    BE->>BE: Áp dụng Ma trận Quyết định 3 tầng (Present / PendingReview / Rejected)
    BE->>DB: Lưu AttendanceRecord (chỉ lưu ảnh bằng chứng nếu PendingReview)
    BE->>HUB: Broadcast AttendanceRecorded & LiveAttendanceEvent
    HUB-->>FE: Cập nhật sĩ số & hiển thị thông báo tức thì
    BE-->>FE: Trả về AttendanceProcessResultDto
```

### 3.3. Thiết kế Cơ sở dữ liệu (PostgreSQL — 12 Entity tách file riêng)

Toàn bộ lược đồ CSDL được quản lý bằng EF Core Migrations (`20261120071728_createDB`) với 12 lớp Entity tách riêng trong `backend-net/Core/Entities/`:

```mermaid
erDiagram
    Classroom ||--o{ Student : "has"
    Classroom ||--o{ CourseShift : "has"
    ApplicationUser ||--o{ CourseShift : "teaches"
    CourseShift ||--o{ AttendanceSession : "opens"
    Student ||--o{ FaceEmbedding : "enrolls (5 angles)"
    Student ||--o{ AttendanceRecord : "records"
    AttendanceSession ||--o{ AttendanceRecord : "contains"
    AttendanceSession ||--o{ AbsenceExplanation : "receives"
    Student ||--o{ AbsenceExplanation : "submits"
    ApplicationUser ||--o{ AuditLog : "generates"
```

| STT | File Entity (`Core/Entities/`) | Bảng PostgreSQL | Mô tả vai trò |
| :-: | :--- | :--- | :--- |
| 1 | `BaseEntity.cs` | *(Lớp cơ sở)* | Cung cấp `Id` (`uuid`) và `CreatedAt` (`timestamp with time zone`). |
| 2 | `Classroom.cs` | `Classrooms` | Danh mục lớp học phần (`ClassCode` unique, `ClassName`, `AcademicYear`, `Faculty`). |
| 3 | `CourseShift.cs` | `CourseShifts` | Lịch ca học cố định (môn học, phòng học, giảng viên, thứ, khung giờ). |
| 4 | `Student.cs` | `Students` | Hồ sơ sinh viên (`StudentCode` unique) và trạng thái đồng thuận `BiometricConsent`, `BiometricActive`. |
| 5 | `FaceEmbedding.cs` | `FaceEmbeddings` | Lưu vector 512-D đã mã hóa AES-256-GCM (`EncryptedVector`), góc chụp (`AngleLabel`) và `QualityScore`. |
| 6 | `AttendanceSession.cs` | `AttendanceSessions` | Phiên điểm danh thực tế theo ngày (`Open` / `Closed`). |
| 7 | `AttendanceRecord.cs` | `AttendanceRecords` | Bản ghi hiện diện (`Present`, `PendingReview`, `Rejected`, `Absent`), điểm `ConfidenceScore`, `LivenessScore`, `EvidenceImagePath`. |
| 8 | `AbsenceExplanation.cs` | `AbsenceExplanations` | Đơn giải trình vắng mặt kèm minh chứng và trạng thái duyệt. |
| 9 | `AuditLog.cs` | `AuditLogs` | Nhật ký kiểm toán hành động quản trị & bảo mật. |
| 10 | `SystemSetting.cs` | `SystemSettings` | Cấu hình động của hệ thống (ngưỡng tương đồng, ngưỡng liveness). |
| 11 | `Identity/ApplicationUser.cs` | `Users` | Tài khoản ASP.NET Core Identity (`Guid`), liên kết tùy chọn tới `StudentId`. |
| 12 | `Identity/ApplicationRole.cs` | `Roles` | Vai trò phân quyền (`Admin`, `Lecturer`, `Student`). |

### 3.4. Thiết kế Ma trận Quyết định 3 Tầng (3-Tier Decision Matrix)
| Tầng | Điều kiện ngưỡng | Kết quả (`DecisionStatus`) | Xử lý lưu trữ & Quyền riêng tư |
| :--- | :--- | :--- | :--- |
| **Tầng 1 (Tự động)** | `Similarity >= 0.75` và `Liveness >= 0.70` | `Present` (`AutoApproved`) | **Không lưu ảnh khuôn mặt** (Zero Photo Storage). |
| **Tầng 2 (Nghi vấn)** | `0.55 <= Similarity < 0.75` hoặc `Liveness < 0.70` | `PendingReview` (`Pending`) | Lưu ảnh bằng chứng vào `/wwwroot/evidence`, đưa vào hàng chờ giảng viên duyệt. |
| **Tầng 3 (Từ chối)** | `Similarity < 0.55` | `Rejected` | Từ chối ghi nhận, phát âm thanh cảnh báo trên Kiosk. |

---

## CHƯƠNG 4: TRIỂN KHAI VÀ CÀI ĐẶT HỆ THỐNG

### 4.1. Tổ chức Mã nguồn Dự án
* **`ai-service/`**: FastAPI server tích hợp `InsightFaceEngine` (`SCRFD` + `ArcFace`), `LivenessDetector` (Anti-Spoofing v2), `QualityChecker`, `ImagePreprocessor` (CLAHE/Gamma) và hàm `decode_image` có fallback bằng **Pillow** giúp xử lý ổn định mọi ảnh JPEG/WebP từ webcam và điện thoại.
* **`backend-net/`**: Tổ chức theo 6 project trong `SmartAttendance.slnx`:
  * `Core`: 12 file Entity riêng biệt và các Enum (`UserRole`, `SessionStatus`, `DecisionStatus`, `ReviewStatus`).
  * `DataAccess`: `AppDbContext` cấu hình thuần `UseNpgsql` + `MigrationsAssembly("SmartAttendance.DataAccess")`, Repository Pattern & Unit of Work.
  * `Application`: `AttendanceAppService` (điểm danh theo lớp, Open-Gate 1:N, điểm danh bù theo `StudentId` hoặc `StudentCode`), `SessionAppService` (mở/đóng phiên, tự động đánh vắng, tính lũy kế nguy cơ cấm thi), `DashboardAppService` (KPI + Weekly Heatmap 7 ngày từ PostgreSQL), `StudentAppService`.
  * `Services`: `BiometricCryptoService` (AES-256-GCM), `QrTokenService` (TOTP HMAC-SHA256 20s), `NotificationService` (gửi Email SMTP & Telegram Bot với fallback log), `ExportService` (ClosedXML), `AiServiceClient`.
  * `API`: Controllers bảo vệ bằng `[Authorize(Roles = "Admin,Lecturer")]`, `AttendanceHub` (`/hubs/attendance`), tự động chạy `MigrateAsync()` và seed dữ liệu khởi tạo khi khởi động.
  * `Tests`: Project `xUnit` kiểm thử tự động các thành phần bảo mật và lõi tính toán.
* **`frontend-next/`**: Next.js 16 (Turbopack) + Redux Toolkit + Tailwind CSS:
  * **AppShell hiện đại (`AppShell.tsx`)**: Sidebar phân nhóm 3 cụm nghiệp vụ, Topbar mỏng kèm Breadcrumb, trạng thái đăng nhập JWT và chế độ toàn màn hình riêng cho `/edge-camera` & `/login`.
  * **Kiosk thông minh (`kiosk/page.tsx`)**: Hỗ trợ chuyển đổi tức thì giữa **Theo Lớp Học** và **Cổng Trường 1:N**, modal **Mã QR Động đếm ngược 20s**, điểm danh bù, mô phỏng khung hình JPEG hợp lệ và modal **Báo cáo Tổng kết & Cảnh báo Học vụ** khi chốt ca.
  * **Dashboard Real-time (`dashboard/page.tsx`)**: Tự động cập nhật KPI và biểu đồ Weekly Heatmap 7 ngày từ dữ liệu PostgreSQL qua SignalR mà không cần F5.

### 4.2. Các Endpoint API & SignalR chính
| Nhóm | Endpoint | Phân quyền | Chức năng |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/login`, `GET /api/auth/me` | Public / `[Authorize]` | Đăng nhập JWT HS256, lấy thông tin user hiện tại |
| **Attendance** | `POST /api/attendance/frame` | Public (Kiosk/QR 20s) | Điểm danh khuôn mặt theo ca học + kiểm tra QR động |
| **Attendance** | `POST /api/attendance/open-gate-frame` | Public (Kiosk 1:N) | Nhận diện 1:N toàn trường, tự định tuyến vào ca học mở |
| **Attendance** | `POST /api/attendance/manual-checkin` | `Admin, Lecturer` | Điểm danh bù theo MSSV / StudentId + phát SignalR |
| **Sessions** | `GET /api/sessions/{id}/dynamic-qr-token` | Public (Kiosk) | Sinh mã QR động TOTP HMAC-SHA256 hiệu lực 20 giây |
| **Sessions** | `POST /api/sessions/{id}/close`, `send-alerts` | `Admin, Lecturer` | Chốt ca tự động đánh vắng, cảnh báo SMTP/Telegram |
| **Reviews** | `GET /api/reviews`, `POST /approve`, `/reject` | `Admin, Lecturer` | Xem và duyệt/từ chối các ca nghi vấn có ảnh bằng chứng |
| **Reports** | `GET /api/reports/.../export-excel`, `POST /import-students` | Public / `Admin, Lecturer` | Xuất bảng điểm danh `.xlsx` và nhập danh sách SV Excel |
| **Dashboard** | `GET /api/dashboard/summary` | Public | Thống kê KPI, cảnh báo vắng liên tiếp và Heatmap 7 ngày |
| **SignalR** | `WS /hubs/attendance` | Real-time Hub | Phát sự kiện `AttendanceRecorded`, `LiveAttendanceEvent`, `SessionClosed` |

---

## CHƯƠNG 5: KIỂM THỬ VÀ ĐÁNH GIÁ THỰC NGHIỆM

### 5.1. Kết quả Kiểm thử Tự động (Unit Tests — xUnit)
Toàn bộ 12 test cases trong `backend-net/Tests/SmartAttendance.Tests.csproj` đã chạy và đạt **100% PASSED** trong **52 ms**:

| Bộ Test | Số lượng | Nội dung kiểm thử | Kết quả |
| :--- | :---: | :--- | :---: |
| `QrTokenServiceTests` | 4 | Sinh & xác thực token HMAC-SHA256 hợp lệ; chặn sai `SessionId`; chặn token bị sửa đổi; chặn chuỗi base64 lỗi | **PASSED (4/4)** |
| `BiometricCryptoServiceTests` | 3 | Mã hóa/giải mã chính xác vector 512-D; kiểm chứng random nonce khác nhau mỗi lần mã hóa; phát hiện giả mạo ciphertext (`CryptographicException`) | **PASSED (3/3)** |
| `AiAndNotificationServiceTests` | 5 | Kiểm chứng Cosine Similarity (trùng khớp `1.0`, trực giao `0.0`, đối ngược `-1.0`, lệch chiều `0.0`) và fallback an toàn của `NotificationService` | **PASSED (5/5)** |

### 5.2. Kiểm thử Tích hợp & Build Hệ thống
| Hạng mục kiểm thử | Kết quả | Ghi chú chi tiết |
| :--- | :---: | :--- |
| **Backend .NET 9 Build** | **PASSED** | Biên dịch toàn bộ solution (`Core`, `DataAccess`, `Application`, `Services`, `API`, `Tests`) — **0 Error(s)**. |
| **Frontend Next.js 16 Build** | **PASSED** | TypeScript 0 lỗi, Turbopack build và prerender thành công **12/12 routes** (bao gồm `/login`, `/kiosk`, `/dashboard`, `/edge-camera`). |
| **PostgreSQL EF Core Migrations** | **PASSED** | `dotnet ef database update` và `has-pending-model-changes` xác nhận schema đồng bộ 100% với `__EFMigrationsHistory`. |
| **Chống điểm danh hộ (QR Động)** | **PASSED** | Gửi token giả/hết hạn $\rightarrow$ Backend từ chối ngay; gửi token hợp lệ trong 20s $\rightarrow$ chuyển tiếp AI xử lý thành công. |

### 5.3. Đánh giá Thực nghiệm Sinh trắc học (M17 — `experiments/evaluate_metrics.py`)
| Chỉ số đánh giá | Kết quả đạt được | Chuẩn tham chiếu |
| :--- | :---: | :--- |
| **EER (Equal Error Rate)** | `0.15%` (tại ngưỡng $T = 0.60$) | $< 1.0\%$ |
| **FAR tại $T_{high} = 0.75$** | `0.000%` | Chống nhận nhầm tuyệt đối |
| **APCER (Anti-Spoofing)** | `0.20%` | Đạt chuẩn ISO/IEC 30107-3 ($< 3.0\%$) |
| **BPCER (Anti-Spoofing)** | `0.10%` | Tỷ lệ từ chối nhầm người thật cực thấp |

---

## CHƯƠNG 6: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

### 6.1. Kết luận
Dự án **SmartAttend AI** đã hoàn thành đầy đủ và vượt mức các yêu cầu của Đề tài 1.5, xây dựng thành công một hệ thống điểm danh thông minh khép kín từ thu thập sinh trắc học 5 góc, điểm danh đa kênh (Kiosk lớp học, Cổng trường 1:N, Điện thoại Edge qua QR động 20s), cập nhật thời gian thực qua SignalR, đến tự động chốt ca, cảnh báo nguy cơ cấm thi qua SMTP/Telegram và xuất báo cáo Excel. Hệ thống đạt độ tin cậy cao nhờ kiến trúc phân tầng sạch, cơ sở dữ liệu PostgreSQL quản lý bằng EF Core Migrations, bảo mật JWT/AES-256-GCM và bộ kiểm thử tự động xUnit.

### 6.2. Hướng phát triển mở rộng
1. **Tìm kiếm Vector siêu tốc với `pgvector` (HNSW Index):** Nâng cấp truy vấn 1:N trực tiếp trong PostgreSQL để phục vụ quy mô toàn trường $> 10.000$ sinh viên với độ trễ tìm kiếm $< 3\text{ms}$.
2. **Tích hợp luồng Camera IP giám sát (RTSP Stream):** Kết nối trực tiếp camera an ninh cố định tại cửa phòng học để điểm danh ngầm tự động không cần sinh viên dừng thao tác.
3. **Chế độ Ngoại tuyến (Offline Edge Mode):** Lưu tạm bản ghi điểm danh vào IndexedDB/SQLite cục bộ khi mất kết nối mạng và tự đồng bộ khi có mạng trở lại.
4. **Thiết lập CI/CD (GitHub Actions):** Tự động chạy `dotnet test`, `dotnet build` và `npm run build` trên mỗi Pull Request.
