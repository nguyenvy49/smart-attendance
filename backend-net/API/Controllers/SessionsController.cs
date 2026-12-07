using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using SmartAttendance.API.Hubs;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SessionsController : ControllerBase
    {
        private readonly ISessionAppService _sessionAppService;
        private readonly IQrTokenService _qrTokenService;
        private readonly IHubContext<AttendanceHub> _hubContext;

        public SessionsController(
            ISessionAppService sessionAppService,
            IQrTokenService qrTokenService,
            IHubContext<AttendanceHub> hubContext)
        {
            _sessionAppService = sessionAppService;
            _qrTokenService = qrTokenService;
            _hubContext = hubContext;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var sessions = await _sessionAppService.GetAllAsync();
            return Ok(sessions);
        }

        [HttpGet("shifts")]
        public async Task<IActionResult> GetCourseShifts()
        {
            var shifts = await _sessionAppService.GetCourseShiftsAsync();
            return Ok(shifts);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var result = await _sessionAppService.GetByIdAsync(id);
            if (result == null) return NotFound();
            return Ok(result);
        }

        [HttpGet("{id}/dynamic-qr-token")]
        public async Task<IActionResult> GetDynamicQrToken(Guid id)
        {
            var session = await _sessionAppService.GetByIdAsync(id);
            if (session == null)
            {
                return NotFound(new { message = "Phiên điểm danh không tồn tại." });
            }

            var tokenDto = _qrTokenService.GenerateDynamicToken(id, validitySeconds: 20);
            return Ok(tokenDto);
        }

        [Authorize(Roles = "Admin,Lecturer")]
        [HttpPost("open")]
        public async Task<IActionResult> OpenSession([FromBody] StartSessionDto dto)
        {
            try
            {
                var lecturerUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
                var userId = !string.IsNullOrEmpty(lecturerUserId) && Guid.TryParse(lecturerUserId, out var g) ? g : Guid.NewGuid();

                var sessionId = await _sessionAppService.OpenSessionAsync(dto, userId);
                return Ok(new { success = true, sessionId });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [Authorize(Roles = "Admin,Lecturer")]
        [HttpPost("{id}/close")]
        public async Task<IActionResult> CloseSession(Guid id)
        {
            try
            {
                var summary = await _sessionAppService.CloseSessionAsync(id);

                // Broadcast Session Closed event via SignalR
                await _hubContext.Clients.Group($"session_{id}").SendAsync("SessionClosed", summary);
                await _hubContext.Clients.All.SendAsync("LiveSessionClosed", summary);

                return Ok(new { success = true, summary });
            }
            catch (KeyNotFoundException)
            {
                return NotFound(new { message = "Không tìm thấy phiên điểm danh." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [Authorize(Roles = "Admin,Lecturer")]
        [HttpPost("{id}/send-alerts")]
        public async Task<IActionResult> SendSessionAlerts(Guid id, [FromBody] BatchAlertRequestDto? dto)
        {
            try
            {
                var count = await _sessionAppService.SendBatchSessionAlertsAsync(id, dto?.CustomMessage);
                return Ok(new { success = true, sentCount = count, message = $"Đã gửi cảnh báo tới {count} sinh viên vắng mặt." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
