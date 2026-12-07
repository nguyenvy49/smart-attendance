using System.Net;
using System.Net.Http.Json;
using System.Net.Mail;
using System.Text;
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
        private static readonly HttpClient _httpClient = new() { Timeout = TimeSpan.FromSeconds(10) };

        public NotificationService(ILogger<NotificationService> logger, IConfiguration config)
        {
            _logger = logger;
            _config = config;
        }

        public async Task<bool> SendSessionCloseSummaryEmailAsync(SessionCloseSummaryDto summary, string? recipientEmail = null)
        {
            var targetEmail = recipientEmail ?? _config["Notification:DefaultAdminEmail"] ?? "lecturer@university.edu.vn";
            var subject = $"[SmartAttend AI] Tổng kết điểm danh: {summary.SubjectName} ({summary.ClassCode}) - {summary.SessionDate:dd/MM/yyyy}";

            var absentLines = summary.AbsentStudents.Count > 0
                ? string.Join("\n", summary.AbsentStudents.Select(s =>
                    $"- [{s.StudentCode}] {s.FullName} | Vắng lũy kế: {s.CumulativeAbsenceCount} buổi ({(s.IsHighRisk ? "NGUY CƠ CẤM THI" : "Bình thường")})"))
                : "Không có sinh viên vắng mặt. Lớp hiện diện 100%!";

            var body = $@"THÔNG BÁO TỰ ĐỘNG - KẾT THÚC BUỔI ĐIỂM DANH SINH TRẮC HỌC
Môn học: {summary.SubjectName} ({summary.SubjectCode})
Lớp: {summary.ClassName} ({summary.ClassCode}) | Phòng: {summary.RoomNumber}
Ngày học: {summary.SessionDate:dd/MM/yyyy}

THỐNG KÊ HIỆN DIỆN:
- Tổng sĩ số lớp: {summary.TotalStudents} sinh viên
- Có mặt: {summary.TotalPresent} ({summary.AttendanceRate:F1}%)
- Vắng mặt: {summary.TotalAbsent}
- Chờ duyệt: {summary.TotalPending}

DANH SÁCH SINH VIÊN VẮNG MẶT:
{absentLines}";

            bool smtpSent = await TrySendSmtpEmailAsync(targetEmail, subject, body);
            bool tgSent = await TrySendTelegramMessageAsync($"📊 *{subject}*\n\n" +
                $"• Lớp: `{summary.ClassCode}` | Phòng: `{summary.RoomNumber}`\n" +
                $"• Có mặt: *{summary.TotalPresent}/{summary.TotalStudents}* ({summary.AttendanceRate:F1}%)\n" +
                $"• Vắng mặt: *{summary.TotalAbsent}* | Nguy cơ cấm thi: *{summary.HighRiskStudents.Count}*");

            if (!smtpSent && !tgSent)
            {
                _logger.LogInformation("[NotificationService - Simulation Mode] Session Summary Email -> {Recipient}:\n{Body}", targetEmail, body);
            }

            return true;
        }

        public async Task<bool> SendAbsenceWarningAlertAsync(AbsentStudentDto student, string subjectName, DateTime sessionDate)
        {
            var studentEmail = string.IsNullOrEmpty(student.Email)
                ? $"{student.StudentCode.ToLower()}@student.edu.vn"
                : student.Email;

            var alertLevel = student.IsHighRisk ? "NGUY CƠ CẤM THI" : "CẢNH BÁO CHUYÊN CẦN";
            var subject = $"[SmartAttend AI - {alertLevel}] Thông báo vắng học môn {subjectName}";
            var body = $@"Kính gửi sinh viên {student.FullName} (MSSV: {student.StudentCode}),

Bạn đã vắng mặt trong buổi học môn '{subjectName}' ngày {sessionDate:dd/MM/yyyy}.
- Số buổi vắng lũy kế: {student.CumulativeAbsenceCount} buổi (Tỷ lệ vắng: {student.AbsenceRate:F1}%).

{(student.IsHighRisk
    ? "CẢNH BÁO QUAN TRỌNG: Tỷ lệ vắng mặt của bạn đã đạt/vượt mức 20%. Bạn có nguy cơ bị CẤM THI học phần này theo quy chế đào tạo. Vui lòng liên hệ giảng viên ngay."
    : "Nhắc nhở: Vui lòng tham gia các buổi học tiếp theo đầy đủ để đảm bảo điều kiện dự thi.")}";

            bool smtpSent = await TrySendSmtpEmailAsync(studentEmail, subject, body);
            bool tgSent = false;
            if (student.IsHighRisk)
            {
                tgSent = await TrySendTelegramMessageAsync(
                    $"⚠️ *CẢNH BÁO NGUY CƠ CẤM THI*\n" +
                    $"• SV: *{student.FullName}* (`{student.StudentCode}`)\n" +
                    $"• Môn: {subjectName} ({sessionDate:dd/MM/yyyy})\n" +
                    $"• Vắng lũy kế: *{student.CumulativeAbsenceCount} buổi* ({student.AbsenceRate:F1}%)");
            }

            if (!smtpSent && !tgSent)
            {
                _logger.LogInformation("[NotificationService - Simulation Mode] Absence Alert -> {StudentCode} ({Email}): {Subject}",
                    student.StudentCode, studentEmail, subject);
            }

            return true;
        }

        private async Task<bool> TrySendSmtpEmailAsync(string toEmail, string subject, string body)
        {
            var host = _config["Notification:Smtp:Host"]?.Trim();
            var username = _config["Notification:Smtp:Username"]?.Trim();
            var password = _config["Notification:Smtp:Password"]?.Trim();
            var configuredFrom = _config["Notification:Smtp:FromEmail"]?.Trim();
            var fromEmail = string.IsNullOrWhiteSpace(configuredFrom) ? username : configuredFrom;
            var port = int.TryParse(_config["Notification:Smtp:Port"], out var p) ? p : 587;
            var enableSsl = !bool.TryParse(_config["Notification:Smtp:EnableSsl"], out var ssl) || ssl;

            if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(password))
            {
                _logger.LogInformation("[NotificationService - SMTP] Skipped real SMTP (Host/Username/Password not configured).");
                return false;
            }

            try
            {
                using var client = new SmtpClient(host, port)
                {
                    DeliveryMethod = SmtpDeliveryMethod.Network,
                    UseDefaultCredentials = false,
                    Credentials = new NetworkCredential(username, password),
                    EnableSsl = enableSsl,
                    Timeout = 15000
                };

                using var mail = new MailMessage
                {
                    From = new MailAddress(fromEmail!, "SmartAttend AI", Encoding.UTF8),
                    Subject = subject,
                    SubjectEncoding = Encoding.UTF8,
                    Body = body,
                    BodyEncoding = Encoding.UTF8,
                    IsBodyHtml = false
                };
                mail.To.Add(toEmail);

                await client.SendMailAsync(mail);
                _logger.LogInformation("[NotificationService - SMTP] Sent email to {Recipient} successfully via {Host}:{Port}.", toEmail, host, port);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "[NotificationService - SMTP] Failed to send email to {Recipient} via {Host}:{Port}.", toEmail, host, port);
                return false;
            }
        }

        private async Task<bool> TrySendTelegramMessageAsync(string markdownMessage)
        {
            var botToken = _config["Notification:Telegram:BotToken"];
            var chatId = _config["Notification:Telegram:ChatId"];

            if (string.IsNullOrWhiteSpace(botToken) || string.IsNullOrWhiteSpace(chatId))
            {
                return false;
            }

            try
            {
                var url = $"https://api.telegram.org/bot{botToken}/sendMessage";
                var payload = new
                {
                    chat_id = chatId,
                    text = markdownMessage,
                    parse_mode = "Markdown"
                };
                var response = await _httpClient.PostAsJsonAsync(url, payload);
                if (response.IsSuccessStatusCode)
                {
                    _logger.LogInformation("[NotificationService - Telegram] Sent alert to chat {ChatId}.", chatId);
                    return true;
                }
                _logger.LogWarning("[NotificationService - Telegram] Telegram API returned {StatusCode}.", response.StatusCode);
                return false;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "[NotificationService - Telegram] Failed to send Telegram message.");
                return false;
            }
        }
    }
}
