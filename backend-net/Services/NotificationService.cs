using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.Services
{
    public class NotificationService : INotificationService
    {
        private readonly ILogger<NotificationService> _logger;
        private readonly IConfiguration _config;

        public NotificationService(ILogger<NotificationService> logger, IConfiguration config)
        {
            _logger = logger;
            _config = config;
        }

        public async Task<bool> SendSessionCloseSummaryEmailAsync(SessionCloseSummaryDto summary, string? recipientEmail = null)
        {
            await Task.Yield();
            var targetEmail = recipientEmail ?? _config["Notification:DefaultAdminEmail"] ?? "lecturer@university.edu.vn";

            var emailBody = $@"
================================================================================
THÔNG BÁO TỰ ĐỘNG - KẾT THÚC BUỔI ĐIỂM DANH SINH TRẮC HỌC
================================================================================
Môn học: {summary.SubjectName} ({summary.SubjectCode})
Lớp: {summary.ClassName} ({summary.ClassCode}) | Phòng: {summary.RoomNumber}
Ngày học: {summary.SessionDate:dd/MM/yyyy}

--- THỐNG KÊ HIỆN DIỆN ---
Tổng sĩ số lớp: {summary.TotalStudents} sinh viên
Có mặt (Present): {summary.TotalPresent} ({(summary.TotalStudents > 0 ? (double)summary.TotalPresent / summary.TotalStudents * 100 : 0):F1}%)
Vắng mặt (Absent): {summary.TotalAbsent} ({(summary.TotalStudents > 0 ? (double)summary.TotalAbsent / summary.TotalStudents * 100 : 0):F1}%)
Chờ duyệt (Pending): {summary.TotalPending}

--- DANH SÁCH SINH VIÊN VẮNG MẶT ---
{(summary.AbsentStudents.Count > 0 ? string.Join("\n", summary.AbsentStudents.Select(s => $"- [{s.StudentCode}] {s.FullName} | Vắng lũy kế: {s.CumulativeAbsenceCount} buổi ({(s.IsHighRisk ? "NGUY CƠ CẤM THI" : "Bình thường")})")) : "Không có sinh viên vắng mặt. Lớp hiện diện 100%!")}

Hệ thống đã tự động xuất và lưu trữ dữ liệu tại máy chủ.
================================================================================";

            _logger.LogInformation("[NotificationService] Dispatching Session Summary Email to {Recipient}:\n{Body}", targetEmail, emailBody);
            return true;
        }

        public async Task<bool> SendAbsenceWarningAlertAsync(AbsentStudentDto student, string subjectName, DateTime sessionDate)
        {
            await Task.Yield();
            var studentEmail = string.IsNullOrEmpty(student.Email) ? $"{student.StudentCode.ToLower()}@student.edu.vn" : student.Email;

            var alertLevel = student.IsHighRisk ? "NGUY HIỂM: NGUY CƠ CẤM THI" : "CẢNH BÁO CHUYÊN CẦN";
            var alertMessage = $@"
[HỆ THỐNG CẢNH BÁO HỌC VỤ TỰ ĐỘNG - {alertLevel}]
Kính gửi sinh viên {student.FullName} (MSSV: {student.StudentCode}),
Bạn đã vắng mặt trong buổi học môn '{subjectName}' vào ngày {sessionDate:dd/MM/yyyy}.
- Số buổi vắng lũy kế trong học phần: {student.CumulativeAbsenceCount} buổi (Tỷ lệ vắng: {student.AbsenceRate:F1}%).
{(student.IsHighRisk ? "CẢNH BÁO QUAN TRỌNG: Tỷ lệ vắng mặt của bạn đã đạt/vượt mức 20%. Bạn có nguy cơ bị CẤM THI học phần này theo quy chế đào tạo. Vui lòng liên hệ giảng viên hoặc văn phòng khoa." : "Nhắc nhở: Vui lòng tham gia các buổi học tiếp theo đầy đủ để đảm bảo điều kiện dự thi.")}
";

            _logger.LogInformation("[NotificationService] Sent Absence Alert to Student {StudentCode} ({Email}): {Message}", 
                student.StudentCode, studentEmail, alertMessage.Trim());
            return true;
        }
    }
}
