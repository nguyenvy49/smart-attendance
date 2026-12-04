using System.ComponentModel.DataAnnotations;
using SmartAttendance.Core.Entities.Identity;

namespace SmartAttendance.Core.Entities
{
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
}
