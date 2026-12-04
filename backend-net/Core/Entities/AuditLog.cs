using System.ComponentModel.DataAnnotations;
using SmartAttendance.Core.Entities.Identity;

namespace SmartAttendance.Core.Entities
{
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
}
