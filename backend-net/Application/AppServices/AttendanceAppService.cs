using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;
using SmartAttendance.Core.Entities;
using SmartAttendance.Core.Enums;
using SmartAttendance.DataAccess.UnitOfWork;

namespace SmartAttendance.Application.AppServices
{
    public class AttendanceAppService : IAttendanceAppService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAiServiceClient _aiClient;
        private readonly IBiometricCryptoService _crypto;
        private readonly IConfiguration _config;
        private readonly ILogger<AttendanceAppService> _logger;

        private readonly float _highThreshold;
        private readonly float _lowThreshold;
        private readonly float _livenessThreshold;

        public AttendanceAppService(
            IUnitOfWork uow,
            IAiServiceClient aiClient,
            IBiometricCryptoService crypto,
            IConfiguration config,
            ILogger<AttendanceAppService> logger)
        {
            _uow = uow;
            _aiClient = aiClient;
            _crypto = crypto;
            _config = config;
            _logger = logger;

            _highThreshold = float.Parse(config["Biometric:SimilarityHighThreshold"] ?? "0.75");
            _lowThreshold = float.Parse(config["Biometric:SimilarityLowThreshold"] ?? "0.55");
            _livenessThreshold = float.Parse(config["Biometric:LivenessThreshold"] ?? "0.70");
        }

        public async Task<AttendanceProcessResultDto> ProcessAttendanceFrameAsync(
            Guid sessionId,
            string imageBase64,
            Guid? lecturerUserId = null)
        {
            var session = await _uow.AttendanceSessionRepository.GetWithDetailsAsync(sessionId);

            if (session == null || session.Status == SessionStatus.Closed)
            {
                return new AttendanceProcessResultDto
                {
                    Success = false,
                    Message = "Phiên điểm danh không tồn tại hoặc đã đóng."
                };
            }

            // Step 1: Passive Liveness Anti-Spoofing (M5)
            var liveness = await _aiClient.VerifyPassiveLivenessAsync(imageBase64);
            bool isLivenessPassed = liveness.IsReal && (liveness.LivenessScore >= _livenessThreshold);

            // Step 2: Feature Extraction (M4)
            var featureResult = await _aiClient.ExtractEmbeddingAsync(imageBase64);
            if (!featureResult.Success || featureResult.Embedding.Length == 0)
            {
                return new AttendanceProcessResultDto
                {
                    Success = false,
                    Message = "Không phát hiện khuôn mặt hợp lệ trong khung hình."
                };
            }

            var probeEmbedding = featureResult.Embedding;

            // Step 3: Fetch active registered students with consent (M3 & M9)
            var classroomId = session.CourseShift?.ClassroomId ?? Guid.Empty;
            var students = await _uow.StudentRepository.GetActiveByClassroomAsync(classroomId);

            if (!students.Any())
            {
                return new AttendanceProcessResultDto
                {
                    Success = false,
                    Message = "Không có sinh viên nào có dữ liệu khuôn mặt hợp lệ trong lớp này."
                };
            }

            // Step 4: Multi-angle Cosine matching in-memory (M4)
            Guid bestStudentId = Guid.Empty;
            string bestStudentCode = string.Empty;
            string bestStudentName = string.Empty;
            float maxSimilarity = -1f;

            foreach (var student in students)
            {
                foreach (var emb in student.FaceEmbeddings)
                {
                    try
                    {
                        var candidateVector = _crypto.DecryptEmbedding(emb.EncryptedVector);
                        var sim = _aiClient.ComputeCosineSimilarity(probeEmbedding, candidateVector);
                        if (sim > maxSimilarity)
                        {
                            maxSimilarity = sim;
                            bestStudentId = student.Id;
                            bestStudentCode = student.StudentCode;
                            bestStudentName = student.FullName;
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Error decrypting embedding for student {StudentId}", student.Id);
                    }
                }
            }

            // Anti-duplicate check
            var existingRecord = await _uow.AttendanceRecordRepository.GetBySessionAndStudentAsync(sessionId, bestStudentId);

            if (existingRecord != null && existingRecord.Decision == DecisionStatus.Present)
            {
                return new AttendanceProcessResultDto
                {
                    Success = true,
                    Decision = DecisionStatus.Present,
                    ReviewStatus = ReviewStatus.AutoApproved,
                    StudentId = bestStudentId,
                    StudentCode = bestStudentCode,
                    FullName = bestStudentName,
                    SimilarityScore = maxSimilarity,
                    LivenessScore = liveness.LivenessScore,
                    RecordId = existingRecord.Id,
                    Message = $"Sinh viên {bestStudentName} ({bestStudentCode}) đã điểm danh thành công trước đó."
                };
            }

            // Step 5: 3-Tier Decision Matrix (M4, M6, M7)
            DecisionStatus decision;
            ReviewStatus review;
            string? evidencePath = null;
            string message;

            if (maxSimilarity >= _highThreshold && isLivenessPassed)
            {
                // Tier 1: CAO -> Có mặt tự động (Auto present, zero photo storage)
                decision = DecisionStatus.Present;
                review = ReviewStatus.AutoApproved;
                message = $"Điểm danh thành công: {bestStudentName} ({bestStudentCode}) - Độ khớp: {maxSimilarity * 100:F1}%";
            }
            else if (maxSimilarity >= _lowThreshold)
            {
                // Tier 2: TRUNG BÌNH hoặc Liveness nghi vấn -> Hàng chờ duyệt thủ công (M7)
                decision = DecisionStatus.PendingReview;
                review = ReviewStatus.Pending;
                evidencePath = await SaveEvidenceImageAsync(imageBase64, sessionId, bestStudentId);
                message = isLivenessPassed
                    ? $"Độ khớp trung bình ({maxSimilarity * 100:F1}%), chuyển vào hàng đợi duyệt thủ công."
                    : $"Nghi vấn giả mạo (Liveness: {liveness.LivenessScore:F2}), lưu bằng chứng và chuyển giảng viên duyệt.";
            }
            else
            {
                // Tier 3: THẤP -> Từ chối
                decision = DecisionStatus.Rejected;
                review = ReviewStatus.Pending;
                message = $"Không nhận diện được danh tính (Độ khớp tối đa: {Math.Max(0, maxSimilarity) * 100:F1}%).";
            }

            // Save record
            AttendanceRecord record;
            if (existingRecord != null)
            {
                existingRecord.Timestamp = DateTime.UtcNow;
                existingRecord.ConfidenceScore = maxSimilarity;
                existingRecord.LivenessScore = liveness.LivenessScore;
                existingRecord.Decision = decision;
                existingRecord.Review = review;
                if (!string.IsNullOrEmpty(evidencePath)) existingRecord.EvidenceImagePath = evidencePath;
                _uow.AttendanceRecordRepository.Update(existingRecord);
                record = existingRecord;
            }
            else
            {
                record = new AttendanceRecord
                {
                    SessionId = sessionId,
                    StudentId = bestStudentId != Guid.Empty ? bestStudentId : students.First().Id,
                    Timestamp = DateTime.UtcNow,
                    ConfidenceScore = maxSimilarity,
                    LivenessScore = liveness.LivenessScore,
                    Decision = decision,
                    Review = review,
                    EvidenceImagePath = evidencePath,
                    Notes = message
                };
                await _uow.AttendanceRecordRepository.AddAsync(record);
            }

            await _uow.CompleteAsync();

            return new AttendanceProcessResultDto
            {
                Success = decision != DecisionStatus.Rejected,
                Decision = decision,
                ReviewStatus = review,
                StudentId = bestStudentId != Guid.Empty ? bestStudentId : null,
                StudentCode = bestStudentCode,
                FullName = bestStudentName,
                SimilarityScore = maxSimilarity,
                LivenessScore = liveness.LivenessScore,
                RecordId = record.Id,
                Message = message
            };
        }

        public async Task<bool> ApprovePendingRecordAsync(Guid recordId, Guid lecturerUserId)
        {
            var record = await _uow.AttendanceRecordRepository.GetByIdAsync(recordId);
            if (record == null) return false;

            record.Decision = DecisionStatus.Present;
            record.Review = ReviewStatus.ApprovedByLecturer;
            record.ReviewedByUserId = lecturerUserId;
            record.ReviewedAt = DateTime.UtcNow;
            record.Notes = "Giảng viên xác nhận hiện diện hợp lệ.";

            _uow.AttendanceRecordRepository.Update(record);
            await _uow.CompleteAsync();
            return true;
        }

        public async Task<bool> RejectPendingRecordAsync(Guid recordId, Guid lecturerUserId, string? reason)
        {
            var record = await _uow.AttendanceRecordRepository.GetByIdAsync(recordId);
            if (record == null) return false;

            record.Decision = DecisionStatus.Rejected;
            record.Review = ReviewStatus.RejectedByLecturer;
            record.ReviewedByUserId = lecturerUserId;
            record.ReviewedAt = DateTime.UtcNow;
            record.Notes = reason ?? "Giảng viên từ chối hiện diện.";

            _uow.AttendanceRecordRepository.Update(record);
            await _uow.CompleteAsync();
            return true;
        }

        public async Task<AttendanceProcessResultDto> ManualCheckInAsync(
            Guid sessionId,
            Guid? studentId,
            string? studentCode,
            Guid lecturerUserId,
            string reason)
        {
            var session = await _uow.AttendanceSessionRepository.GetByIdAsync(sessionId);
            if (session == null)
            {
                return new AttendanceProcessResultDto
                {
                    Success = false,
                    Decision = DecisionStatus.Rejected,
                    Message = "Phiên điểm danh không tồn tại."
                };
            }

            Student? student = null;
            if (studentId.HasValue && studentId.Value != Guid.Empty)
            {
                student = await _uow.StudentRepository.GetByIdAsync(studentId.Value);
            }
            else if (!string.IsNullOrWhiteSpace(studentCode))
            {
                student = await _uow.StudentRepository.GetByCodeAsync(studentCode.Trim());
            }

            if (student == null)
            {
                return new AttendanceProcessResultDto
                {
                    Success = false,
                    Decision = DecisionStatus.Rejected,
                    Message = $"Không tìm thấy sinh viên{(string.IsNullOrWhiteSpace(studentCode) ? "" : $" có mã '{studentCode.Trim()}'")}."
                };
            }

            var record = await _uow.AttendanceRecordRepository.GetBySessionAndStudentAsync(sessionId, student.Id);
            var noteText = $"Điểm danh bù thủ công: {reason}";

            if (record == null)
            {
                record = new AttendanceRecord
                {
                    SessionId = sessionId,
                    StudentId = student.Id,
                    Timestamp = DateTime.UtcNow,
                    ConfidenceScore = 1.0f,
                    LivenessScore = 1.0f,
                    Decision = DecisionStatus.Present,
                    Review = ReviewStatus.ApprovedByLecturer,
                    ReviewedByUserId = lecturerUserId,
                    ReviewedAt = DateTime.UtcNow,
                    Notes = noteText
                };
                await _uow.AttendanceRecordRepository.AddAsync(record);
            }
            else
            {
                record.Decision = DecisionStatus.Present;
                record.Review = ReviewStatus.ApprovedByLecturer;
                record.ReviewedByUserId = lecturerUserId;
                record.ReviewedAt = DateTime.UtcNow;
                record.Notes = noteText;
                _uow.AttendanceRecordRepository.Update(record);
            }

            await _uow.CompleteAsync();

            return new AttendanceProcessResultDto
            {
                Success = true,
                Decision = DecisionStatus.Present,
                ReviewStatus = ReviewStatus.ApprovedByLecturer,
                StudentId = student.Id,
                StudentCode = student.StudentCode,
                FullName = student.FullName,
                SimilarityScore = 1.0f,
                LivenessScore = 1.0f,
                RecordId = record.Id,
                Message = $"Điểm danh bù thành công cho {student.FullName} ({student.StudentCode})."
            };
        }

        public async Task<List<PendingReviewItemDto>> GetPendingReviewsAsync()
        {
            var records = await _uow.AttendanceRecordRepository.GetPendingReviewsAsync();
            return records.Select(r => new PendingReviewItemDto
            {
                RecordId = r.Id,
                SessionId = r.SessionId,
                StudentId = r.StudentId,
                StudentCode = r.Student?.StudentCode ?? "",
                FullName = r.Student?.FullName ?? "",
                ClassCode = r.Student?.Classroom?.ClassCode ?? "",
                SimilarityScore = r.ConfidenceScore,
                LivenessScore = r.LivenessScore,
                EvidenceImagePath = r.EvidenceImagePath,
                Timestamp = r.Timestamp,
                Notes = r.Notes
            }).ToList();
        }

        public async Task<OpenGateAttendanceResultDto> ProcessOpenGateAttendanceFrameAsync(
            string imageBase64,
            Guid? operatorUserId = null)
        {
            // Step 1: Passive Liveness Anti-Spoofing
            var liveness = await _aiClient.VerifyPassiveLivenessAsync(imageBase64);
            bool isLivenessPassed = liveness.IsReal && (liveness.LivenessScore >= _livenessThreshold);

            // Step 2: Feature Extraction (probe embedding)
            var featureResult = await _aiClient.ExtractEmbeddingAsync(imageBase64);
            if (!featureResult.Success || featureResult.Embedding.Length == 0)
            {
                return new OpenGateAttendanceResultDto
                {
                    Success = false,
                    Decision = DecisionStatus.Rejected,
                    Message = "Không phát hiện khuôn mặt hợp lệ trong khung hình."
                };
            }

            var probeEmbedding = featureResult.Embedding;

            // Step 3: Fetch all active registered students with consent across school (1:N)
            var allStudents = await _uow.StudentRepository.GetAllActiveWithEmbeddingsAsync();
            if (!allStudents.Any())
            {
                return new OpenGateAttendanceResultDto
                {
                    Success = false,
                    Decision = DecisionStatus.Rejected,
                    Message = "Chưa có sinh viên nào đăng ký dữ liệu khuôn mặt hợp lệ trong hệ thống."
                };
            }

            // Step 4: 1:N Vector Cosine Matching
            Student? bestStudent = null;
            float maxSimilarity = -1f;

            foreach (var student in allStudents)
            {
                foreach (var emb in student.FaceEmbeddings)
                {
                    try
                    {
                        var candidateVector = _crypto.DecryptEmbedding(emb.EncryptedVector);
                        var sim = _aiClient.ComputeCosineSimilarity(probeEmbedding, candidateVector);
                        if (sim > maxSimilarity)
                        {
                            maxSimilarity = sim;
                            bestStudent = student;
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Lỗi giải mã embedding cho sinh viên {StudentId}", student.Id);
                    }
                }
            }

            if (bestStudent == null || maxSimilarity < _lowThreshold)
            {
                return new OpenGateAttendanceResultDto
                {
                    Success = false,
                    Decision = DecisionStatus.Rejected,
                    SimilarityScore = maxSimilarity,
                    LivenessScore = liveness.LivenessScore,
                    Message = $"Không nhận diện được danh tính sinh viên (Độ khớp tối đa: {Math.Max(0, maxSimilarity) * 100:F1}%)."
                };
            }

            // Decision checking
            DecisionStatus decision = DecisionStatus.Present;
            ReviewStatus review = ReviewStatus.AutoApproved;
            if (maxSimilarity < _highThreshold || !isLivenessPassed)
            {
                decision = DecisionStatus.PendingReview;
                review = ReviewStatus.Pending;
            }

            // Step 5: Check if student has an active Open Session right now
            var openSessions = await _uow.AttendanceSessionRepository.GetActiveOpenSessionsAsync();
            var matchedSession = openSessions.FirstOrDefault(s => s.CourseShift?.ClassroomId == bestStudent.ClassroomId);

            if (matchedSession != null)
            {
                // Found active class session! Record attendance for this session
                var existingRecord = await _uow.AttendanceRecordRepository.GetBySessionAndStudentAsync(matchedSession.Id, bestStudent.Id);
                if (existingRecord != null && existingRecord.Decision == DecisionStatus.Present)
                {
                    return new OpenGateAttendanceResultDto
                    {
                        Success = true,
                        Decision = DecisionStatus.Present,
                        ReviewStatus = existingRecord.Review,
                        StudentId = bestStudent.Id,
                        StudentCode = bestStudent.StudentCode,
                        FullName = bestStudent.FullName,
                        ClassCode = bestStudent.Classroom?.ClassCode,
                        ClassName = bestStudent.Classroom?.ClassName,
                        SimilarityScore = maxSimilarity,
                        LivenessScore = liveness.LivenessScore,
                        AssignedSessionId = matchedSession.Id,
                        SubjectName = matchedSession.CourseShift?.SubjectName,
                        RoomNumber = matchedSession.CourseShift?.RoomNumber,
                        CheckInType = "SESSION_CHECKIN",
                        Message = $"Sinh viên {bestStudent.FullName} ({bestStudent.StudentCode}) đã điểm danh thành công trước đó."
                    };
                }

                if (existingRecord == null)
                {
                    var record = new AttendanceRecord
                    {
                        SessionId = matchedSession.Id,
                        StudentId = bestStudent.Id,
                        Timestamp = DateTime.UtcNow,
                        ConfidenceScore = maxSimilarity,
                        LivenessScore = liveness.LivenessScore,
                        Decision = decision,
                        Review = review,
                        Notes = $"Điểm danh tự động qua Kiosk Cổng trường 1:N (Độ khớp: {maxSimilarity * 100:F1}%)"
                    };
                    await _uow.AttendanceRecordRepository.AddAsync(record);
                    await _uow.CompleteAsync();
                }

                return new OpenGateAttendanceResultDto
                {
                    Success = true,
                    Decision = decision,
                    ReviewStatus = review,
                    StudentId = bestStudent.Id,
                    StudentCode = bestStudent.StudentCode,
                    FullName = bestStudent.FullName,
                    ClassCode = bestStudent.Classroom?.ClassCode,
                    ClassName = bestStudent.Classroom?.ClassName,
                    SimilarityScore = maxSimilarity,
                    LivenessScore = liveness.LivenessScore,
                    AssignedSessionId = matchedSession.Id,
                    SubjectName = matchedSession.CourseShift?.SubjectName,
                    RoomNumber = matchedSession.CourseShift?.RoomNumber,
                    CheckInType = "SESSION_CHECKIN",
                    Message = $"Điểm danh tự động thành công: {bestStudent.FullName} ({bestStudent.StudentCode}) - Môn: {matchedSession.CourseShift?.SubjectName} (Phòng {matchedSession.CourseShift?.RoomNumber})."
                };
            }

            // If no active session, grant Campus Gate Pass
            return new OpenGateAttendanceResultDto
            {
                Success = true,
                Decision = decision,
                ReviewStatus = review,
                StudentId = bestStudent.Id,
                StudentCode = bestStudent.StudentCode,
                FullName = bestStudent.FullName,
                ClassCode = bestStudent.Classroom?.ClassCode,
                ClassName = bestStudent.Classroom?.ClassName,
                SimilarityScore = maxSimilarity,
                LivenessScore = liveness.LivenessScore,
                CheckInType = "CAMPUS_GATE_PASS",
                Message = $"Xác thực danh tính sinh viên thành công: {bestStudent.FullName} ({bestStudent.StudentCode}) - Lớp {bestStudent.Classroom?.ClassCode}. Đã ghi nhận lượt vào cổng trường."
            };
        }

        private async Task<string> SaveEvidenceImageAsync(string imageBase64, Guid sessionId, Guid studentId)
        {
            var storageDir = _config["Storage:EvidenceDir"] ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "evidence");
            if (!Directory.Exists(storageDir)) Directory.CreateDirectory(storageDir);

            var fileName = $"evidence_s{sessionId}_st{studentId}_{DateTime.UtcNow:yyyyMMdd_HHmmss}.jpg";
            var fullPath = Path.Combine(storageDir, fileName);

            var cleanBase64 = imageBase64.Contains(",") ? imageBase64.Split(',')[1] : imageBase64;
            var imageBytes = Convert.FromBase64String(cleanBase64);
            await File.WriteAllBytesAsync(fullPath, imageBytes);

            return $"/evidence/{fileName}";
        }
    }
}

