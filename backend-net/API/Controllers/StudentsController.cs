using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class StudentsController : ControllerBase
    {
        private readonly IStudentAppService _studentAppService;

        public StudentsController(IStudentAppService studentAppService)
        {
            _studentAppService = studentAppService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] Guid? classroomId)
        {
            var list = await _studentAppService.GetAllAsync(classroomId);
            return Ok(list);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var student = await _studentAppService.GetByIdAsync(id);
            if (student == null) return NotFound();
            return Ok(student);
        }

        [Authorize(Roles = "Admin,Lecturer")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateStudentDto dto)
        {
            try
            {
                var created = await _studentAppService.CreateAsync(dto);
                return Ok(created);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost("consent")]
        public async Task<IActionResult> UpdateConsent([FromBody] ConsentRequestDto dto)
        {
            var success = await _studentAppService.UpdateConsentAsync(dto);
            if (!success) return NotFound(new { message = "Không tìm thấy sinh viên." });
            return Ok(new { success = true });
        }

        [HttpPost("check-quality")]
        public async Task<IActionResult> CheckQuality([FromBody] AttendanceFrameRequest request)
        {
            var result = await _studentAppService.CheckQualityAsync(request.ImageBase64);
            return Ok(result);
        }

        [HttpPost("enroll-angle")]
        public async Task<IActionResult> EnrollFaceAngle([FromBody] FaceEnrollmentAngleDto dto)
        {
            try
            {
                var result = await _studentAppService.EnrollFaceAngleAsync(dto);
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
