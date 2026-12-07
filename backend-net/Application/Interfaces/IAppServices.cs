using SmartAttendance.Application.DTOs;

namespace SmartAttendance.Application.Interfaces
{
    public interface IAttendanceAppService
    {
        Task<AttendanceProcessResultDto> ProcessAttendanceFrameAsync(
            Guid sessionId,
            string imageBase64,
            Guid? lecturerUserId = null);

        Task<OpenGateAttendanceResultDto> ProcessOpenGateAttendanceFrameAsync(
            string imageBase64,
            Guid? operatorUserId = null);

        Task<bool> ApprovePendingRecordAsync(Guid recordId, Guid lecturerUserId);
        Task<bool> RejectPendingRecordAsync(Guid recordId, Guid lecturerUserId, string? reason);
        Task<AttendanceProcessResultDto> ManualCheckInAsync(Guid sessionId, Guid? studentId, string? studentCode, Guid lecturerUserId, string reason);
        Task<List<PendingReviewItemDto>> GetPendingReviewsAsync();
    }

    public interface IStudentAppService
    {
        Task<List<StudentDto>> GetAllAsync(Guid? classroomId);
        Task<StudentDto?> GetByIdAsync(Guid id);
        Task<StudentDto> CreateAsync(CreateStudentDto dto);
        Task<bool> UpdateConsentAsync(ConsentRequestDto dto);
        Task<object> EnrollFaceAngleAsync(FaceEnrollmentAngleDto dto);
        Task<AiQualityResult> CheckQualityAsync(string imageBase64);
    }

    public interface ISessionAppService
    {
        Task<List<AttendanceSessionDto>> GetAllAsync();
        Task<object?> GetByIdAsync(Guid id);
        Task<Guid> OpenSessionAsync(StartSessionDto dto, Guid openedByUserId);
        Task<SessionCloseSummaryDto> CloseSessionAsync(Guid id);
        Task<int> SendBatchSessionAlertsAsync(Guid sessionId, string? customMessage);
        Task<object> GetCourseShiftsAsync();
    }

    public interface IDashboardAppService
    {
        Task<DashboardSummaryDto> GetSummaryAsync();
    }
}

