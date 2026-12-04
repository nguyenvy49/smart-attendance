using System.ComponentModel.DataAnnotations;

namespace SmartAttendance.Core.Entities
{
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
}
