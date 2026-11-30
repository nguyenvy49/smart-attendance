using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SessionsController : ControllerBase
    {
        private readonly ISessionAppService _sessionAppService;

        public SessionsController(ISessionAppService sessionAppService)
        {
            _sessionAppService = sessionAppService;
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

        [HttpPost("{id}/close")]
        public async Task<IActionResult> CloseSession(Guid id)
        {
            var success = await _sessionAppService.CloseSessionAsync(id);
            if (!success) return NotFound();
            return Ok(new { success = true, message = "Phiên điểm danh đã kết thúc." });
        }
    }
}
