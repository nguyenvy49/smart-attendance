using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReportsController : ControllerBase
    {
        private readonly IExportService _exportService;

        public ReportsController(IExportService exportService)
        {
            _exportService = exportService;
        }

        [HttpGet("sessions/{id}/export-excel")]
        public async Task<IActionResult> ExportSessionExcel(Guid id)
        {
            try
            {
                var bytes = await _exportService.ExportSessionAttendanceToExcelAsync(id);
                return File(
                    bytes,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    $"DiemDanh_Phien_{id:N}.xlsx"
                );
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("classes/{id}/export-excel")]
        public async Task<IActionResult> ExportClassExcel(Guid id)
        {
            try
            {
                var bytes = await _exportService.ExportClassAttendanceSummaryToExcelAsync(id);
                return File(
                    bytes,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    $"ChuyenCan_Lop_{id:N}.xlsx"
                );
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [Authorize(Roles = "Admin,Lecturer")]
        [HttpPost("classes/{id}/import-students")]
        public async Task<IActionResult> ImportStudents(Guid id, IFormFile file)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(new { message = "Vui lòng chọn file Excel để import." });
            }

            try
            {
                using var stream = file.OpenReadStream();
                int imported = await _exportService.ImportStudentsFromExcelAsync(id, stream);
                return Ok(new { success = true, count = imported, message = $"Đã import thành công {imported} sinh viên." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = $"Lỗi khi đọc file Excel: {ex.Message}" });
            }
        }
    }
}

