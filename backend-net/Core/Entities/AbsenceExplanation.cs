using System.ComponentModel.DataAnnotations;
using SmartAttendance.Core.Entities.Identity;

namespace SmartAttendance.Core.Entities
{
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
}
