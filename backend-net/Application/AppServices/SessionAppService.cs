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
        private readonly INotificationService _notificationService;

        public SessionAppService(IUnitOfWork uow, INotificationService notificationService)
        {
            _uow = uow;
            _notificationService = notificationService;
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

            var recordsMap = s.Records
                .GroupBy(r => r.StudentId)
                .ToDictionary(g => g.Key, g => g.OrderByDescending(r => r.CreatedAt).First());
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

        public async Task<SessionCloseSummaryDto> CloseSessionAsync(Guid id)
        {
            var session = await _uow.AttendanceSessionRepository.GetWithDetailsAsync(id);
            if (session == null) throw new KeyNotFoundException("Không tìm thấy buổi học.");

            session.Status = SessionStatus.Closed;

            // Fetch all students in the classroom
            var classroomId = session.CourseShift?.ClassroomId ?? Guid.Empty;
            var classroomStudents = classroomId != Guid.Empty
                ? (await _uow.StudentRepository.GetAllAsync()).Where(s => s.ClassroomId == classroomId).ToList()
                : new List<Student>();

            // Identify absent students: enrolled in class but no Present/Pending attendance record
            var checkedInStudentIds = session.Records
                .Where(r => r.Decision == DecisionStatus.Present || r.Decision == DecisionStatus.PendingReview)
                .Select(r => r.StudentId)
                .ToHashSet();

            var absentStudents = classroomStudents
                .Where(s => !checkedInStudentIds.Contains(s.Id))
                .ToList();

            // Auto-create Absent records for students who did not check in
            foreach (var student in absentStudents)
            {
                var existingRec = session.Records.FirstOrDefault(r => r.StudentId == student.Id);
                if (existingRec == null)
                {
                    var absentRecord = new AttendanceRecord
                    {
                        SessionId = session.Id,
                        StudentId = student.Id,
                        Timestamp = DateTime.UtcNow,
                        ConfidenceScore = 0f,
                        LivenessScore = 0f,
                        Decision = DecisionStatus.Absent,
                        Review = ReviewStatus.AutoApproved,
                        Notes = "Tự động ghi nhận vắng mặt khi giảng viên kết thúc phiên điểm danh."
                    };
                    await _uow.AttendanceRecordRepository.AddAsync(absentRecord);
                }
                else if (existingRec.Decision != DecisionStatus.Present)
                {
                    existingRec.Decision = DecisionStatus.Absent;
                    _uow.AttendanceRecordRepository.Update(existingRec);
                }
            }

            _uow.AttendanceSessionRepository.Update(session);
            await _uow.CompleteAsync();

            // Calculate student absence statistics & academic risk
            var absentDtoList = new List<AbsentStudentDto>();
            var highRiskList = new List<AbsentStudentDto>();

            foreach (var student in absentStudents)
            {
                var (absentCount, totalSessions) = await _uow.AttendanceSessionRepository.GetStudentAbsenceStatsAsync(student.Id, session.CourseShiftId);
                absentCount = Math.Max(1, absentCount);
                totalSessions = Math.Max(1, totalSessions);
                double absenceRate = (double)absentCount / totalSessions * 100.0;
                bool isHighRisk = absenceRate >= 20.0 || absentCount >= 3;

                var dto = new AbsentStudentDto
                {
                    StudentId = student.Id,
                    StudentCode = student.StudentCode,
                    FullName = student.FullName,
                    Email = student.Email,
                    CumulativeAbsenceCount = absentCount,
                    TotalSessionsCount = totalSessions,
                    AbsenceRate = absenceRate,
                    IsHighRisk = isHighRisk
                };

                absentDtoList.Add(dto);
                if (isHighRisk)
                {
                    highRiskList.Add(dto);
                }

                // Dispatch academic alert to student
                await _notificationService.SendAbsenceWarningAlertAsync(
                    dto,
                    session.CourseShift?.SubjectName ?? "Môn học",
                    session.SessionDate
                );
            }

            int totalStudents = classroomStudents.Count;
            int totalPresent = session.Records.Count(r => r.Decision == DecisionStatus.Present);
            int totalPending = session.Records.Count(r => r.Decision == DecisionStatus.PendingReview);
            int totalAbsent = absentStudents.Count;
            double attendanceRate = totalStudents > 0 ? (double)totalPresent / totalStudents * 100.0 : 0.0;

            var summary = new SessionCloseSummaryDto
            {
                SessionId = session.Id,
                SubjectName = session.CourseShift?.SubjectName ?? "",
                SubjectCode = session.CourseShift?.SubjectCode ?? "",
                ClassCode = session.CourseShift?.Classroom?.ClassCode ?? "",
                ClassName = session.CourseShift?.Classroom?.ClassName ?? "",
                RoomNumber = session.CourseShift?.RoomNumber ?? "",
                SessionDate = session.SessionDate,
                TotalStudents = totalStudents,
                TotalPresent = totalPresent,
                TotalAbsent = totalAbsent,
                TotalPending = totalPending,
                AttendanceRate = attendanceRate,
                AbsentStudents = absentDtoList,
                HighRiskStudents = highRiskList,
                AlertsDispatched = absentDtoList.Count,
                Message = $"Phiên điểm danh đã kết thúc thành công. Đã tự động gửi thông báo chuyên cần tới {absentDtoList.Count} sinh viên vắng mặt."
            };

            // Send summary email to Lecturer
            await _notificationService.SendSessionCloseSummaryEmailAsync(summary);

            return summary;
        }

        public async Task<int> SendBatchSessionAlertsAsync(Guid sessionId, string? customMessage)
        {
            var session = await _uow.AttendanceSessionRepository.GetWithDetailsAsync(sessionId);
            if (session == null) throw new KeyNotFoundException("Không tìm thấy buổi học.");

            var absentRecords = session.Records.Where(r => r.Decision == DecisionStatus.Absent).ToList();
            int sentCount = 0;
            foreach (var record in absentRecords)
            {
                if (record.Student != null)
                {
                    var (absentCount, totalSessions) = await _uow.AttendanceSessionRepository.GetStudentAbsenceStatsAsync(record.StudentId, session.CourseShiftId);
                    var dto = new AbsentStudentDto
                    {
                        StudentId = record.StudentId,
                        StudentCode = record.Student.StudentCode,
                        FullName = record.Student.FullName,
                        Email = record.Student.Email,
                        CumulativeAbsenceCount = Math.Max(1, absentCount),
                        TotalSessionsCount = Math.Max(1, totalSessions),
                        AbsenceRate = totalSessions > 0 ? (double)absentCount / totalSessions * 100.0 : 0.0,
                        IsHighRisk = absentCount >= 3
                    };
                    await _notificationService.SendAbsenceWarningAlertAsync(dto, session.CourseShift?.SubjectName ?? "Môn học", session.SessionDate);
                    sentCount++;
                }
            }
            return sentCount;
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

