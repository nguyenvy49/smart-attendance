using SmartAttendance.Core.Entities.Identity;
using SmartAttendance.Core.Enums;

namespace SmartAttendance.Core.Entities
{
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
}
