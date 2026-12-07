using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Core.Entities;
using SmartAttendance.DataAccess;

namespace SmartAttendance.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ClassroomsController : ControllerBase
    {
        private readonly AppDbContext _db;

        public ClassroomsController(AppDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var classrooms = await _db.Classrooms
                .Include(c => c.Students)
                .Select(c => new ClassroomDto
                {
                    Id = c.Id,
                    ClassCode = c.ClassCode,
                    ClassName = c.ClassName,
                    AcademicYear = c.AcademicYear,
                    Faculty = c.Faculty,
                    StudentCount = c.Students.Count
                })
                .ToListAsync();

            return Ok(classrooms);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var c = await _db.Classrooms
                .Include(x => x.Students)
                .FirstOrDefaultAsync(x => x.Id == id);

            if (c == null) return NotFound();

            return Ok(new ClassroomDto
            {
                Id = c.Id,
                ClassCode = c.ClassCode,
                ClassName = c.ClassName,
                AcademicYear = c.AcademicYear,
                Faculty = c.Faculty,
                StudentCount = c.Students.Count
            });
        }

        [Authorize(Roles = "Admin,Lecturer")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateClassroomDto dto)
        {
            if (await _db.Classrooms.AnyAsync(c => c.ClassCode == dto.ClassCode))
            {
                return BadRequest(new { message = $"Mã lớp {dto.ClassCode} đã tồn tại." });
            }

            var classroom = new Classroom
            {
                ClassCode = dto.ClassCode,
                ClassName = dto.ClassName,
                AcademicYear = dto.AcademicYear,
                Faculty = dto.Faculty
            };

            _db.Classrooms.Add(classroom);
            await _db.SaveChangesAsync();

            return Ok(new ClassroomDto
            {
                Id = classroom.Id,
                ClassCode = classroom.ClassCode,
                ClassName = classroom.ClassName,
                AcademicYear = classroom.AcademicYear,
                Faculty = classroom.Faculty,
                StudentCount = 0
            });
        }
    }
}

