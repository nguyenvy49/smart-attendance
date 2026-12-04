using System.ComponentModel.DataAnnotations;
using SmartAttendance.Core.Entities.Identity;
using SmartAttendance.Core.Enums;

namespace SmartAttendance.Core.Entities
{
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
}
