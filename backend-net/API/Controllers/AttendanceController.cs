using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using SmartAttendance.API.Hubs;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;
using SmartAttendance.Core.Enums;

namespace SmartAttendance.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AttendanceController : ControllerBase
    {
        private readonly IAttendanceAppService _attendanceAppService;
        private readonly IHubContext<AttendanceHub> _hubContext;
        private readonly IQrTokenService _qrTokenService;

        public AttendanceController(
            IAttendanceAppService attendanceAppService,
            IHubContext<AttendanceHub> hubContext,
            IQrTokenService qrTokenService)
        {
            _attendanceAppService = attendanceAppService;
            _hubContext = hubContext;
            _qrTokenService = qrTokenService;
        }

        [HttpPost("frame")]
        public async Task<IActionResult> ProcessFrame([FromBody] AttendanceFrameRequest request)
        {
            if (string.IsNullOrEmpty(request.ImageBase64))
            {
                return BadRequest(new { message = "Khung hình không hợp lệ." });
            }

            // Anti-Proxy Check: If frame comes from Mobile Edge QR, validate rotating time-based token
            if (!string.IsNullOrEmpty(request.QrToken))
            {
                var isTokenValid = _qrTokenService.ValidateDynamicToken(request.SessionId, request.QrToken, out var errorMsg);
                if (!isTokenValid)
                {
                    return BadRequest(new AttendanceProcessResultDto
                    {
                        Success = false,
                        Decision = DecisionStatus.Rejected,
                        Message = errorMsg ?? "Mã QR động đã hết hạn. Vui lòng quét trực tiếp mã QR đang đổi trên màn hình lớp học để chống điểm danh hộ."
                    });
                }
            }

            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            Guid? lecturerId = !string.IsNullOrEmpty(userIdStr) && Guid.TryParse(userIdStr, out var g) ? g : null;

            var result = await _attendanceAppService.ProcessAttendanceFrameAsync(
                request.SessionId,
                request.ImageBase64,
                lecturerId);

            // SignalR Real-Time Broadcasting
            if (result.Success)
            {
                var realtimeEvent = new RealtimeAttendanceEventDto
                {
                    SessionId = request.SessionId,
                    StudentId = result.StudentId,
                    StudentCode = result.StudentCode,
                    FullName = result.FullName,
                    Status = result.Decision,
                    SimilarityScore = result.SimilarityScore,
                    LivenessScore = result.LivenessScore,
                    CheckInTime = DateTime.UtcNow,
                    VerificationMethod = !string.IsNullOrEmpty(request.QrToken) ? "MOBILE_DYNAMIC_QR_FACIAL" : "KIOSK_FACIAL_RECOGNITION",
                    FlaggedForReview = result.ReviewStatus == ReviewStatus.Pending,
                    Message = result.Message
                };

                // Broadcast to session group (for Kiosk / Classroom TV view)
                await _hubContext.Clients.Group($"session_{request.SessionId}").SendAsync("AttendanceRecorded", realtimeEvent);

                // Broadcast to all (for Lecturer Dashboard live feed)
                await _hubContext.Clients.All.SendAsync("LiveAttendanceEvent", realtimeEvent);
            }

            return Ok(result);
        }

        [HttpPost("open-gate-frame")]
        public async Task<IActionResult> ProcessOpenGateFrame([FromBody] OpenGateFrameRequest request)
        {
            if (string.IsNullOrEmpty(request.ImageBase64))
            {
                return BadRequest(new OpenGateAttendanceResultDto
                {
                    Success = false,
                    Message = "Khung hình không hợp lệ."
                });
            }

            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            Guid? operatorId = !string.IsNullOrEmpty(userIdStr) && Guid.TryParse(userIdStr, out var g) ? g : null;

            var result = await _attendanceAppService.ProcessOpenGateAttendanceFrameAsync(request.ImageBase64, operatorId);

            // SignalR Live Broadcast if matched
            if (result.Success && result.StudentId.HasValue)
            {
                var realtimeEvent = new RealtimeAttendanceEventDto
                {
                    SessionId = result.AssignedSessionId ?? Guid.Empty,
                    StudentId = result.StudentId,
                    StudentCode = result.StudentCode,
                    FullName = result.FullName,
                    Status = result.Decision,
                    SimilarityScore = result.SimilarityScore,
                    LivenessScore = result.LivenessScore,
                    CheckInTime = DateTime.UtcNow,
                    VerificationMethod = "OPEN_GATE_1_TO_N_FACIAL",
                    FlaggedForReview = result.ReviewStatus == ReviewStatus.Pending,
                    Message = result.Message
                };

                if (result.AssignedSessionId.HasValue)
                {
                    await _hubContext.Clients.Group($"session_{result.AssignedSessionId}").SendAsync("AttendanceRecorded", realtimeEvent);
                }
                await _hubContext.Clients.All.SendAsync("LiveAttendanceEvent", realtimeEvent);
            }

            return Ok(result);
        }

        [Authorize(Roles = "Admin,Lecturer")]
        [HttpPost("manual-checkin")]
        public async Task<IActionResult> ManualCheckIn([FromBody] ManualCheckInDto dto)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            Guid lecturerId = !string.IsNullOrEmpty(userIdStr) && Guid.TryParse(userIdStr, out var g) ? g : Guid.NewGuid();

            var result = await _attendanceAppService.ManualCheckInAsync(
                dto.SessionId,
                dto.StudentId,
                dto.StudentCode,
                lecturerId,
                dto.Reason);

            if (!result.Success)
            {
                return BadRequest(new { message = result.Message });
            }

            var realtimeEvent = new RealtimeAttendanceEventDto
            {
                SessionId = dto.SessionId,
                StudentId = result.StudentId,
                StudentCode = result.StudentCode,
                FullName = result.FullName,
                Status = result.Decision,
                SimilarityScore = result.SimilarityScore,
                LivenessScore = result.LivenessScore,
                CheckInTime = DateTime.UtcNow,
                VerificationMethod = "MANUAL_LECTURER_CHECKIN",
                FlaggedForReview = false,
                Message = result.Message
            };

            await _hubContext.Clients.Group($"session_{dto.SessionId}").SendAsync("AttendanceRecorded", realtimeEvent);
            await _hubContext.Clients.All.SendAsync("LiveAttendanceEvent", realtimeEvent);

            return Ok(result);
        }
    }
}
