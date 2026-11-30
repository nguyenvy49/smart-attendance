using Microsoft.EntityFrameworkCore;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;
using SmartAttendance.Core.Enums;
using SmartAttendance.DataAccess.UnitOfWork;

namespace SmartAttendance.Application.AppServices
{
    public class DashboardAppService : IDashboardAppService
    {
        private readonly IUnitOfWork _uow;

        public DashboardAppService(IUnitOfWork uow)
        {
            _uow = uow;
        }

        public async Task<DashboardSummaryDto> GetSummaryAsync()
        {
            var totalStudents = await _uow.StudentRepository.Query().CountAsync();
            var activeSessions = await _uow.AttendanceSessionRepository.Query()
                .CountAsync(s => s.Status == SessionStatus.Open);

            var pendingReviewsCount = await _uow.AttendanceRecordRepository.Query()
                .CountAsync(r => r.Decision == DecisionStatus.PendingReview && r.Review == ReviewStatus.Pending);

            var allRecords = await _uow.AttendanceRecordRepository.Query().ToListAsync();
            int totalRecords = allRecords.Count;
            int presentRecords = allRecords.Count(r => r.Decision == DecisionStatus.Present);
            float overallRate = totalRecords > 0 ? (float)presentRecords / totalRecords * 100 : 92.5f;

            // Recent Sessions
            var recentSessions = await _uow.AttendanceSessionRepository.Query()
                .Include(s => s.CourseShift)
                .ThenInclude(cs => cs.Classroom)
                .ThenInclude(c => c.Students)
                .Include(s => s.Records)
                .OrderByDescending(s => s.CreatedAt)
                .Take(5)
                .Select(s => new RecentSessionStatDto
                {
                    SessionId = s.Id,
                    SubjectName = s.CourseShift != null ? s.CourseShift.SubjectName : "",
                    ClassCode = s.CourseShift != null && s.CourseShift.Classroom != null ? s.CourseShift.Classroom.ClassCode : "",
                    Date = s.SessionDate,
                    PresentCount = s.Records.Count(r => r.Decision == DecisionStatus.Present),
                    TotalCount = s.CourseShift != null && s.CourseShift.Classroom != null ? s.CourseShift.Classroom.Students.Count : 0
                })
                .ToListAsync();

            // Consecutive Absences Alert (M13)
            var riskAlerts = new List<RiskAlertDto>();
            var students = await _uow.StudentRepository.Query()
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .ToListAsync();

            foreach (var st in students)
            {
                var studentRecords = st.AttendanceRecords.OrderByDescending(r => r.Timestamp).ToList();
                int consecutiveAbsent = 0;
                foreach (var rec in studentRecords)
                {
                    if (rec.Decision == DecisionStatus.Rejected || rec.Decision == DecisionStatus.PendingReview)
                        consecutiveAbsent++;
                    else
                        break;
                }

                if (consecutiveAbsent >= 2)
                {
                    riskAlerts.Add(new RiskAlertDto
                    {
                        StudentId = st.Id,
                        StudentCode = st.StudentCode,
                        FullName = st.FullName,
                        ClassCode = st.Classroom?.ClassCode ?? "",
                        ConsecutiveAbsences = consecutiveAbsent,
                        AttendanceRate = studentRecords.Count > 0 ? (float)studentRecords.Count(r => r.Decision == DecisionStatus.Present) / studentRecords.Count * 100 : 0f,
                        AlertLevel = consecutiveAbsent >= 3 ? "Critical" : "Warning"
                    });
                }
            }

            return new DashboardSummaryDto
            {
                TotalStudents = totalStudents,
                ActiveSessions = activeSessions,
                OverallAttendanceRate = (float)Math.Round(overallRate, 1),
                PendingReviewsCount = pendingReviewsCount,
                RiskAlerts = riskAlerts,
                RecentSessions = recentSessions
            };
        }
    }
}

