using Microsoft.EntityFrameworkCore;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;
using SmartAttendance.Core.Entities;
using SmartAttendance.DataAccess.UnitOfWork;

namespace SmartAttendance.Application.AppServices
{
    public class StudentAppService : IStudentAppService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAiServiceClient _aiClient;
        private readonly IBiometricCryptoService _crypto;

        public StudentAppService(
            IUnitOfWork uow,
            IAiServiceClient aiClient,
            IBiometricCryptoService crypto)
        {
            _uow = uow;
            _aiClient = aiClient;
            _crypto = crypto;
        }

        public async Task<List<StudentDto>> GetAllAsync(Guid? classroomId)
        {
            var query = _uow.StudentRepository.Query()
                .Include(s => s.Classroom)
                .Include(s => s.FaceEmbeddings)
                .AsQueryable();

            if (classroomId.HasValue)
            {
                query = query.Where(s => s.ClassroomId == classroomId.Value);
            }

            return await query.Select(s => new StudentDto
            {
                Id = s.Id,
                StudentCode = s.StudentCode,
                FullName = s.FullName,
                Email = s.Email,
                Phone = s.Phone,
                ClassroomId = s.ClassroomId,
                ClassCode = s.Classroom != null ? s.Classroom.ClassCode : "",
                BiometricConsent = s.BiometricConsent,
                BiometricActive = s.BiometricActive,
                EnrolledAnglesCount = s.FaceEmbeddings.Count
            }).ToListAsync();
        }

        public async Task<StudentDto?> GetByIdAsync(Guid id)
        {
            var s = await _uow.StudentRepository.GetWithEmbeddingsAsync(id);
            if (s == null) return null;

            return new StudentDto
            {
                Id = s.Id,
                StudentCode = s.StudentCode,
                FullName = s.FullName,
                Email = s.Email,
                Phone = s.Phone,
                ClassroomId = s.ClassroomId,
                ClassCode = s.Classroom?.ClassCode,
                BiometricConsent = s.BiometricConsent,
                BiometricActive = s.BiometricActive,
                EnrolledAnglesCount = s.FaceEmbeddings.Count
            };
        }

        public async Task<StudentDto> CreateAsync(CreateStudentDto dto)
        {
            var existing = await _uow.StudentRepository.GetByCodeAsync(dto.StudentCode);
            if (existing != null)
            {
                throw new InvalidOperationException($"Mã số sinh viên {dto.StudentCode} đã tồn tại.");
            }

            var student = new Student
            {
                StudentCode = dto.StudentCode,
                FullName = dto.FullName,
                Email = dto.Email,
                Phone = dto.Phone,
                ClassroomId = dto.ClassroomId,
                BiometricConsent = false,
                BiometricActive = false
            };

            await _uow.StudentRepository.AddAsync(student);
            await _uow.CompleteAsync();

            return new StudentDto
            {
                Id = student.Id,
                StudentCode = student.StudentCode,
                FullName = student.FullName,
                Email = student.Email,
                Phone = student.Phone,
                ClassroomId = student.ClassroomId,
                BiometricConsent = false,
                BiometricActive = false,
                EnrolledAnglesCount = 0
            };
        }

        public async Task<bool> UpdateConsentAsync(ConsentRequestDto dto)
        {
            var student = await _uow.StudentRepository.GetWithEmbeddingsAsync(dto.StudentId);
            if (student == null) return false;

            student.BiometricConsent = dto.Consent;
            if (dto.Consent)
            {
                student.ConsentDate = DateTime.UtcNow;
            }
            else
            {
                // M9: Revoke consent -> Deactivate biometrics and purge embeddings
                student.BiometricActive = false;
                foreach (var emb in student.FaceEmbeddings.ToList())
                {
                    _uow.FaceEmbeddingRepository.Delete(emb);
                }

                await _uow.AuditLogRepository.AddAsync(new AuditLog
                {
                    Action = "REVOKE_CONSENT",
                    EntityName = "Student",
                    EntityId = student.Id.ToString(),
                    Details = $"Sinh viên {student.StudentCode} đã rút quyền dữ liệu sinh trắc học. Xóa toàn bộ embedding."
                });
            }

            _uow.StudentRepository.Update(student);
            await _uow.CompleteAsync();
            return true;
        }

        public async Task<AiQualityResult> CheckQualityAsync(string imageBase64)
        {
            return await _aiClient.AssessQualityAsync(imageBase64);
        }

        public async Task<object> EnrollFaceAngleAsync(FaceEnrollmentAngleDto dto)
        {
            var student = await _uow.StudentRepository.GetWithEmbeddingsAsync(dto.StudentId);
            if (student == null) throw new KeyNotFoundException("Không tìm thấy sinh viên.");

            if (!student.BiometricConsent)
            {
                throw new InvalidOperationException("Sinh viên chưa cấp quyền (Consent) sinh trắc học.");
            }

            // Quality Check
            var quality = await _aiClient.AssessQualityAsync(dto.ImageBase64);
            if (!quality.Passed || !quality.FaceDetected)
            {
                throw new InvalidOperationException(quality.Message ?? "Ảnh không đạt tiêu chuẩn chất lượng (độ sắc nét/ánh sáng).");
            }

            // Feature extraction
            var embResult = await _aiClient.ExtractEmbeddingAsync(dto.ImageBase64);
            if (!embResult.Success || embResult.Embedding.Length == 0)
            {
                throw new InvalidOperationException("Không thể trích xuất vector đặc trưng.");
            }

            // Check identity duplication against other students (M3)
            var otherEmbeddings = await _uow.FaceEmbeddingRepository.Query()
                .Where(e => e.StudentId != student.Id)
                .ToListAsync();

            foreach (var other in otherEmbeddings)
            {
                try
                {
                    var otherVec = _crypto.DecryptEmbedding(other.EncryptedVector);
                    var sim = _aiClient.ComputeCosineSimilarity(embResult.Embedding, otherVec);
                    if (sim >= 0.85f)
                    {
                        var conflict = await _uow.StudentRepository.GetByIdAsync(other.StudentId);
                        throw new InvalidOperationException($"Cảnh báo trùng danh tính! Khuôn mặt này quá giống với sinh viên {conflict?.FullName} ({conflict?.StudentCode}).");
                    }
                }
                catch { }
            }

            // Encrypt AES-256 GCM (M3 & M9)
            var encrypted = _crypto.EncryptEmbedding(embResult.Embedding);

            var existingAngle = student.FaceEmbeddings.FirstOrDefault(e => e.AngleLabel == dto.AngleLabel);
            if (existingAngle != null)
            {
                existingAngle.EncryptedVector = encrypted;
                existingAngle.QualityScore = embResult.QualityScore;
                _uow.FaceEmbeddingRepository.Update(existingAngle);
            }
            else
            {
                var newEmb = new FaceEmbedding
                {
                    StudentId = student.Id,
                    EncryptedVector = encrypted,
                    AngleLabel = dto.AngleLabel,
                    QualityScore = embResult.QualityScore
                };
                await _uow.FaceEmbeddingRepository.AddAsync(newEmb);
                student.FaceEmbeddings.Add(newEmb);
            }

            // If 3+ angles registered, activate biometrics
            if (student.FaceEmbeddings.Count >= 3)
            {
                student.BiometricActive = true;
                _uow.StudentRepository.Update(student);
            }

            await _uow.CompleteAsync();

            return new
            {
                success = true,
                angleLabel = dto.AngleLabel,
                totalAngles = student.FaceEmbeddings.Count,
                biometricActive = student.BiometricActive,
                qualityScore = embResult.QualityScore
            };
        }
    }
}

