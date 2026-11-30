using Microsoft.EntityFrameworkCore;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;
using SmartAttendance.Core.Entities;
using SmartAttendance.Core.Enums;
using SmartAttendance.DataAccess.UnitOfWork;

namespace SmartAttendance.Application.AppServices
{
    public class SessionAppService : ISessionAppService
    {
        private readonly IUnitOfWork _uow;

        public SessionAppService(IUnitOfWork uow)
        {
            _uow = uow;
        }

        public async Task<List<AttendanceSessionDto>> GetAllAsync()
        {
            var sessions = await _uow.AttendanceSessionRepository.GetAllWithDetailsAsync();
            return sessions.Select(s => new AttendanceSessionDto
            {
                Id = s.Id,
                CourseShiftId = s.CourseShiftId,
                SubjectCode = s.CourseShift?.SubjectCode ?? "",
                SubjectName = s.CourseShift?.SubjectName ?? "",
                ClassCode = s.CourseShift?.Classroom?.ClassCode ?? "",
                RoomNumber = s.CourseShift?.RoomNumber ?? "",
                SessionDate = s.SessionDate,
                StartTime = s.StartTime.ToString(@"hh\:mm"),
                EndTime = s.EndTime.ToString(@"hh\:mm"),
                Status = s.Status,
                TotalPresent = s.Records.Count(r => r.Decision == DecisionStatus.Present),
                TotalPending = s.Records.Count(r => r.Decision == DecisionStatus.PendingReview),
                TotalStudents = s.CourseShift?.Classroom?.Students.Count ?? 0
            }).ToList();
        }

        public async Task<object?> GetByIdAsync(Guid id)
        {
            var s = await _uow.AttendanceSessionRepository.GetWithDetailsAsync(id);
            if (s == null) return null;

            var recordsMap = s.Records.ToDictionary(r => r.StudentId);
            var classroomStudents = s.CourseShift?.Classroom?.Students ?? new List<Student>();

            var studentStatusList = classroomStudents.Select(st =>
            {
                recordsMap.TryGetValue(st.Id, out var rec);
                return new
                {
                    StudentId = st.Id,
                    st.StudentCode,
                    st.FullName,
                    st.BiometricConsent,
                    st.BiometricActive,
                    IsPresent = rec != null && rec.Decision == DecisionStatus.Present,
                    IsPending = rec != null && rec.Decision == DecisionStatus.PendingReview,
                    Decision = rec?.Decision.ToString() ?? "Absent",
                    Confidence = rec != null ? rec.ConfidenceScore : 0f,
                    Liveness = rec != null ? rec.LivenessScore : 0f,
                    CheckInTime = rec?.Timestamp.ToLocalTime().ToString("HH:mm:ss")
                };
            }).ToList();

            return new
            {
                s.Id,
                s.CourseShiftId,
                SubjectCode = s.CourseShift?.SubjectCode,
                SubjectName = s.CourseShift?.SubjectName,
                ClassCode = s.CourseShift?.Classroom?.ClassCode,
                RoomNumber = s.CourseShift?.RoomNumber,
                s.SessionDate,
                StartTime = s.StartTime.ToString(@"hh\:mm"),
                EndTime = s.EndTime.ToString(@"hh\:mm"),
                Status = s.Status.ToString(),
                TotalPresent = s.Records.Count(r => r.Decision == DecisionStatus.Present),
                TotalPending = s.Records.Count(r => r.Decision == DecisionStatus.PendingReview),
                TotalStudents = classroomStudents.Count,
                Students = studentStatusList
            };
        }

        public async Task<Guid> OpenSessionAsync(StartSessionDto dto, Guid openedByUserId)
        {
            var shift = await _uow.CourseShiftRepository.GetByIdAsync(dto.CourseShiftId);
            if (shift == null) throw new KeyNotFoundException("Không tìm thấy ca học.");

            var session = new AttendanceSession
            {
                CourseShiftId = dto.CourseShiftId,
                SessionDate = DateTime.UtcNow.Date,
                StartTime = dto.StartTime,
                EndTime = dto.EndTime,
                Status = SessionStatus.Open,
                OpenedByUserId = openedByUserId
            };

            await _uow.AttendanceSessionRepository.AddAsync(session);
            await _uow.CompleteAsync();
            return session.Id;
        }

        public async Task<bool> CloseSessionAsync(Guid id)
        {
            var session = await _uow.AttendanceSessionRepository.GetByIdAsync(id);
            if (session == null) return false;

            session.Status = SessionStatus.Closed;
            _uow.AttendanceSessionRepository.Update(session);
            await _uow.CompleteAsync();
            return true;
        }

        public async Task<object> GetCourseShiftsAsync()
        {
            var shifts = await _uow.CourseShiftRepository.Query()
                .Include(cs => cs.Classroom)
                .Select(cs => new
                {
                    cs.Id,
                    cs.SubjectCode,
                    cs.SubjectName,
                    ClassId = cs.ClassroomId,
                    ClassCode = cs.Classroom != null ? cs.Classroom.ClassCode : "",
                    cs.RoomNumber,
                    cs.DayOfWeek,
                    StartTime = cs.StartTime.ToString(@"hh\:mm"),
                    EndTime = cs.EndTime.ToString(@"hh\:mm")
                })
                .ToListAsync();

            return shifts;
        }
    }
}

