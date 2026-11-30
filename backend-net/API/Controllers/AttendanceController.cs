using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AttendanceController : ControllerBase
    {
        private readonly IAttendanceAppService _attendanceAppService;

        public AttendanceController(IAttendanceAppService attendanceAppService)
        {
            _attendanceAppService = attendanceAppService;
        }

        [HttpPost("frame")]
        public async Task<IActionResult> ProcessFrame([FromBody] AttendanceFrameRequest request)
        {
            if (string.IsNullOrEmpty(request.ImageBase64))
            {
                return BadRequest(new { message = "Khung hình không hợp lệ." });
            }

            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            Guid? lecturerId = !string.IsNullOrEmpty(userIdStr) && Guid.TryParse(userIdStr, out var g) ? g : null;

            var result = await _attendanceAppService.ProcessAttendanceFrameAsync(
                request.SessionId,
                request.ImageBase64,
                lecturerId);

            return Ok(result);
        }

        [HttpPost("manual-checkin")]
        public async Task<IActionResult> ManualCheckIn([FromBody] ManualCheckInDto dto)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            Guid lecturerId = !string.IsNullOrEmpty(userIdStr) && Guid.TryParse(userIdStr, out var g) ? g : Guid.NewGuid();

            var success = await _attendanceAppService.ManualCheckInAsync(
                dto.SessionId,
                dto.StudentId,
                lecturerId,
                dto.Reason);

            if (!success)
            {
                return BadRequest(new { message = "Không thể thực hiện điểm danh bù." });
            }

            return Ok(new { success = true, message = "Điểm danh bù thành công." });
        }
    }
}

