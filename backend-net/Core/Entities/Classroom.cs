using System.ComponentModel.DataAnnotations;

namespace SmartAttendance.Core.Entities
{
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
}
