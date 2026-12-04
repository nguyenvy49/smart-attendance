using System.ComponentModel.DataAnnotations;

namespace SmartAttendance.Core.Entities
{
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
}
