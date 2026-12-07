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
            float overallRate = totalRecords > 0 ? (float)presentRecords / totalRecords * 100 : 0f;

            // All sessions with classroom & records for Recent Sessions + Weekly Heatmap
            var allSessions = await _uow.AttendanceSessionRepository.Query()
                .Include(s => s.CourseShift)
                .ThenInclude(cs => cs!.Classroom)
                .ThenInclude(c => c!.Students)
                .Include(s => s.Records)
                .OrderByDescending(s => s.CreatedAt)
                .ToListAsync();

            var recentSessions = allSessions
                .Take(5)
                .Select(s => new RecentSessionStatDto
                {
                    SessionId = s.Id,
                    SubjectName = s.CourseShift?.SubjectName ?? "",
                    ClassCode = s.CourseShift?.Classroom?.ClassCode ?? "",
                    Date = s.SessionDate,
                    PresentCount = s.Records.Count(r => r.Decision == DecisionStatus.Present),
                    TotalCount = s.CourseShift?.Classroom?.Students.Count ?? 0
                })
                .ToList();

            // Real 7-Day Weekly Attendance Heatmap from PostgreSQL
            var today = DateTime.UtcNow.Date;
            var weeklyHeatmap = new List<WeeklyHeatmapItemDto>();
            for (int offset = 6; offset >= 0; offset--)
            {
                var date = today.AddDays(-offset);
                var daySessions = allSessions.Where(s => s.SessionDate.Date == date).ToList();
                int presentCount = daySessions.Sum(s => s.Records.Count(r => r.Decision == DecisionStatus.Present));
                int totalExpected = daySessions.Sum(s => s.CourseShift?.Classroom?.Students.Count ?? 0);
                int rate = totalExpected > 0
                    ? (int)Math.Min(100, Math.Round((double)presentCount / totalExpected * 100))
                    : 0;

                weeklyHeatmap.Add(new WeeklyHeatmapItemDto
                {
                    Day = GetVietnameseDayName(date.DayOfWeek),
                    Date = date.ToString("dd/MM"),
                    Rate = rate,
                    Sessions = daySessions.Count,
                    Present = presentCount,
                    Total = totalExpected
                });
            }

            // Consecutive Absences Alert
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
                    if (rec.Decision == DecisionStatus.Absent || rec.Decision == DecisionStatus.Rejected || rec.Decision == DecisionStatus.PendingReview)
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
                RecentSessions = recentSessions,
                WeeklyHeatmap = weeklyHeatmap
            };
        }

        private static string GetVietnameseDayName(DayOfWeek day) => day switch
        {
            DayOfWeek.Monday => "Thứ 2",
            DayOfWeek.Tuesday => "Thứ 3",
            DayOfWeek.Wednesday => "Thứ 4",
            DayOfWeek.Thursday => "Thứ 5",
            DayOfWeek.Friday => "Thứ 6",
            DayOfWeek.Saturday => "Thứ 7",
            _ => "CN"
        };
    }
}
