using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReviewsController : ControllerBase
    {
        private readonly IAttendanceAppService _attendanceAppService;

        public ReviewsController(IAttendanceAppService attendanceAppService)
        {
            _attendanceAppService = attendanceAppService;
        }

        [HttpGet]
        public async Task<IActionResult> GetPendingReviews()
        {
            var list = await _attendanceAppService.GetPendingReviewsAsync();
            return Ok(list);
        }

        [Authorize(Roles = "Admin,Lecturer")]
        [HttpPost("approve")]
        public async Task<IActionResult> Approve([FromBody] ReviewRecordDto dto)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            Guid lecturerId = !string.IsNullOrEmpty(userIdStr) && Guid.TryParse(userIdStr, out var g) ? g : Guid.NewGuid();

            var success = await _attendanceAppService.ApprovePendingRecordAsync(dto.RecordId, lecturerId);
            if (!success) return NotFound(new { message = "Không tìm thấy bản ghi duyệt." });

            return Ok(new { success = true, message = "Đã duyệt hiện diện thành công." });
        }

        [Authorize(Roles = "Admin,Lecturer")]
        [HttpPost("reject")]
        public async Task<IActionResult> Reject([FromBody] ReviewRecordDto dto)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            Guid lecturerId = !string.IsNullOrEmpty(userIdStr) && Guid.TryParse(userIdStr, out var g) ? g : Guid.NewGuid();

            var success = await _attendanceAppService.RejectPendingRecordAsync(dto.RecordId, lecturerId, dto.Reason);
            if (!success) return NotFound(new { message = "Không tìm thấy bản ghi duyệt." });

            return Ok(new { success = true, message = "Đã từ chối hiện diện." });
        }
    }
}

