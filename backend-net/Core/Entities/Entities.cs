using System.ComponentModel.DataAnnotations;
using SmartAttendance.Core.Entities.Identity;
using SmartAttendance.Core.Enums;

namespace SmartAttendance.Core.Entities
{
    public abstract class BaseEntity
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class Classroom : BaseEntity
    {
        [Required]
        [MaxLength(50)]
        public string ClassCode { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string ClassName { get; set; } = string.Empty;

        [MaxLength(50)]
        public string AcademicYear { get; set; } = "2025-2026";

        [MaxLength(100)]
        public string Faculty { get; set; } = "Công nghệ thông tin";

        public ICollection<Student> Students { get; set; } = new List<Student>();
        public ICollection<CourseShift> CourseShifts { get; set; } = new List<CourseShift>();
    }

    public class CourseShift : BaseEntity
    {
        public Guid ClassroomId { get; set; }
        public Classroom? Classroom { get; set; }

        [Required]
        [MaxLength(50)]
        public string SubjectCode { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string SubjectName { get; set; } = string.Empty;

        public Guid? LecturerId { get; set; }
        public ApplicationUser? Lecturer { get; set; }

        [MaxLength(50)]
        public string RoomNumber { get; set; } = "A1-302";

        public int DayOfWeek { get; set; } = 2; // 2 = Monday ... 8 = Sunday
        public TimeSpan StartTime { get; set; } = new TimeSpan(7, 30, 0);
        public TimeSpan EndTime { get; set; } = new TimeSpan(11, 0, 0);

        public DateTime StartDate { get; set; } = DateTime.UtcNow;
        public DateTime EndDate { get; set; } = DateTime.UtcNow.AddMonths(4);

        public ICollection<AttendanceSession> Sessions { get; set; } = new List<AttendanceSession>();
    }

    public class Student : BaseEntity
    {
        [Required]
        [MaxLength(50)]
        public string StudentCode { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string FullName { get; set; } = string.Empty;

        [MaxLength(100)]
        public string Email { get; set; } = string.Empty;

        [MaxLength(20)]
        public string Phone { get; set; } = string.Empty;

        public Guid ClassroomId { get; set; }
        public Classroom? Classroom { get; set; }

        // M3 & M9 Biometric Consent
        public bool BiometricConsent { get; set; } = false;
        public DateTime? ConsentDate { get; set; }
        public bool BiometricActive { get; set; } = false;

        public ICollection<FaceEmbedding> FaceEmbeddings { get; set; } = new List<FaceEmbedding>();
        public ICollection<AttendanceRecord> AttendanceRecords { get; set; } = new List<AttendanceRecord>();
        public ICollection<AbsenceExplanation> AbsenceExplanations { get; set; } = new List<AbsenceExplanation>();
    }

    public class FaceEmbedding : BaseEntity
    {
        public Guid StudentId { get; set; }
        public Student? Student { get; set; }

        // AES-256 GCM encrypted 512-d float array (M3 & M9)
        [Required]
        public string EncryptedVector { get; set; } = string.Empty;

        [MaxLength(20)]
        public string AngleLabel { get; set; } = "front"; // front, left_30, right_30, tilt_up, tilt_down

        public float QualityScore { get; set; } = 0.95f;
    }

    public class AttendanceSession : BaseEntity
    {
        public Guid CourseShiftId { get; set; }
        public CourseShift? CourseShift { get; set; }

        public DateTime SessionDate { get; set; } = DateTime.UtcNow.Date;
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }

        public SessionStatus Status { get; set; } = SessionStatus.Open;

        public Guid OpenedByUserId { get; set; }
        public ApplicationUser? OpenedByUser { get; set; }

        public ICollection<AttendanceRecord> Records { get; set; } = new List<AttendanceRecord>();
        public ICollection<AbsenceExplanation> Explanations { get; set; } = new List<AbsenceExplanation>();
    }

    public class AttendanceRecord : BaseEntity
    {
        public Guid SessionId { get; set; }
        public AttendanceSession? Session { get; set; }

        public Guid StudentId { get; set; }
        public Student? Student { get; set; }

        public DateTime Timestamp { get; set; } = DateTime.UtcNow;

        public float ConfidenceScore { get; set; } = 0.0f;
        public float LivenessScore { get; set; } = 0.0f;

        public DecisionStatus Decision { get; set; } = DecisionStatus.Present;
        public ReviewStatus Review { get; set; } = ReviewStatus.AutoApproved;

        // Evidence photo crop stored only for PendingReview/suspicious cases
        [MaxLength(255)]
        public string? EvidenceImagePath { get; set; }

        [MaxLength(500)]
        public string? Notes { get; set; }

        public Guid? ReviewedByUserId { get; set; }
        public ApplicationUser? ReviewedByUser { get; set; }
        public DateTime? ReviewedAt { get; set; }
    }

    public class AbsenceExplanation : BaseEntity
    {
        public Guid SessionId { get; set; }
        public AttendanceSession? Session { get; set; }

        public Guid StudentId { get; set; }
        public Student? Student { get; set; }

        [Required]
        [MaxLength(1000)]
        public string Reason { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? ProofDocumentPath { get; set; }

        [MaxLength(20)]
        public string Status { get; set; } = "Pending"; // Pending, Approved, Rejected

        public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;

        public Guid? DecidedByUserId { get; set; }
        public ApplicationUser? DecidedByUser { get; set; }
        public DateTime? DecidedAt { get; set; }

        [MaxLength(500)]
        public string? DecisionNote { get; set; }
    }

    public class AuditLog : BaseEntity
    {
        public Guid? UserId { get; set; }
        public ApplicationUser? User { get; set; }

        [Required]
        [MaxLength(50)]
        public string Action { get; set; } = string.Empty;

        [MaxLength(50)]
        public string EntityName { get; set; } = string.Empty;

        public string? EntityId { get; set; }

        public string? Details { get; set; }

        [MaxLength(50)]
        public string? IpAddress { get; set; }

        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    }

    public class SystemSetting : BaseEntity
    {
        [Required]
        [MaxLength(100)]
        public string Key { get; set; } = string.Empty;

        [Required]
        public string Value { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? Description { get; set; }

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
}
