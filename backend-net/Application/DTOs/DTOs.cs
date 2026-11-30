using SmartAttendance.Core.Enums;

namespace SmartAttendance.Application.DTOs
{
    // Auth
    public class LoginRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class RegisterRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Role { get; set; } = "Student"; // Admin, Lecturer, Student
    }

    public class AuthResponse
    {
        public string Token { get; set; } = string.Empty;
        public Guid UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public Guid? StudentId { get; set; }
    }

    // Classroom & Student
    public class ClassroomDto
    {
        public Guid Id { get; set; }
        public string ClassCode { get; set; } = string.Empty;
        public string ClassName { get; set; } = string.Empty;
        public string AcademicYear { get; set; } = string.Empty;
        public string Faculty { get; set; } = string.Empty;
        public int StudentCount { get; set; }
    }

    public class CreateClassroomDto
    {
        public string ClassCode { get; set; } = string.Empty;
        public string ClassName { get; set; } = string.Empty;
        public string AcademicYear { get; set; } = "2025-2026";
        public string Faculty { get; set; } = "Công nghệ thông tin";
    }

    public class StudentDto
    {
        public Guid Id { get; set; }
        public string StudentCode { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public Guid ClassroomId { get; set; }
        public string? ClassCode { get; set; }
        public bool BiometricConsent { get; set; }
        public bool BiometricActive { get; set; }
        public int EnrolledAnglesCount { get; set; }
    }

    public class CreateStudentDto
    {
        public string StudentCode { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public Guid ClassroomId { get; set; }
    }

    public class ConsentRequestDto
    {
        public Guid StudentId { get; set; }
        public bool Consent { get; set; } // true = grant, false = revoke
    }

    public class FaceEnrollmentAngleDto
    {
        public Guid StudentId { get; set; }
        public string AngleLabel { get; set; } = "front"; // front, left_30, right_30, tilt_up, tilt_down
        public string ImageBase64 { get; set; } = string.Empty;
    }

    // Sessions
    public class StartSessionDto
    {
        public Guid CourseShiftId { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
    }

    public class AttendanceSessionDto
    {
        public Guid Id { get; set; }
        public Guid CourseShiftId { get; set; }
        public string SubjectCode { get; set; } = string.Empty;
        public string SubjectName { get; set; } = string.Empty;
        public string ClassCode { get; set; } = string.Empty;
        public string RoomNumber { get; set; } = string.Empty;
        public DateTime SessionDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public SessionStatus Status { get; set; }
        public int TotalPresent { get; set; }
        public int TotalPending { get; set; }
        public int TotalStudents { get; set; }
    }

    // Attendance Processing
    public class AttendanceFrameRequest
    {
        public Guid SessionId { get; set; }
        public string ImageBase64 { get; set; } = string.Empty;
    }

    public class AttendanceProcessResultDto
    {
        public bool Success { get; set; }
        public DecisionStatus Decision { get; set; }
        public ReviewStatus ReviewStatus { get; set; }
        public Guid? StudentId { get; set; }
        public string? StudentCode { get; set; }
        public string? FullName { get; set; }
        public float SimilarityScore { get; set; }
        public float LivenessScore { get; set; }
        public string Message { get; set; } = string.Empty;
        public Guid? RecordId { get; set; }
    }

    public class ManualCheckInDto
    {
        public Guid SessionId { get; set; }
        public Guid StudentId { get; set; }
        public string Reason { get; set; } = string.Empty;
    }

    public class ReviewRecordDto
    {
        public Guid RecordId { get; set; }
        public bool Approved { get; set; }
        public string? Reason { get; set; }
    }

    public class PendingReviewItemDto
    {
        public Guid RecordId { get; set; }
        public Guid SessionId { get; set; }
        public Guid StudentId { get; set; }
        public string StudentCode { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string ClassCode { get; set; } = string.Empty;
        public float SimilarityScore { get; set; }
        public float LivenessScore { get; set; }
        public string? EvidenceImagePath { get; set; }
        public DateTime Timestamp { get; set; }
        public string? Notes { get; set; }
    }

    // Analytics & Dashboard
    public class DashboardSummaryDto
    {
        public int TotalStudents { get; set; }
        public int ActiveSessions { get; set; }
        public float OverallAttendanceRate { get; set; }
        public int PendingReviewsCount { get; set; }
        public List<RiskAlertDto> RiskAlerts { get; set; } = new();
        public List<RecentSessionStatDto> RecentSessions { get; set; } = new();
    }

    public class RiskAlertDto
    {
        public Guid StudentId { get; set; }
        public string StudentCode { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string ClassCode { get; set; } = string.Empty;
        public int ConsecutiveAbsences { get; set; }
        public float AttendanceRate { get; set; }
        public string AlertLevel { get; set; } = "High"; // Warning, High, Critical
    }

    public class RecentSessionStatDto
    {
        public Guid SessionId { get; set; }
        public string SubjectName { get; set; } = string.Empty;
        public string ClassCode { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public int PresentCount { get; set; }
        public int TotalCount { get; set; }
        public float Rate => TotalCount > 0 ? (float)PresentCount / TotalCount * 100 : 0;
    }
}
