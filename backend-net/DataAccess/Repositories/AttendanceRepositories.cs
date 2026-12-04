using Microsoft.EntityFrameworkCore;
using SmartAttendance.Core.Entities;

namespace SmartAttendance.DataAccess.Repositories
{
    public interface IStudentRepository : IGenericRepository<Student>
    {
        Task<Student?> GetByCodeAsync(string studentCode);
        Task<Student?> GetWithEmbeddingsAsync(Guid id);
        Task<List<Student>> GetActiveByClassroomAsync(Guid classroomId);
        Task<List<Student>> GetAllActiveWithEmbeddingsAsync();
    }

    public class StudentRepository : GenericRepository<Student>, IStudentRepository
    {
        public StudentRepository(AppDbContext context) : base(context) { }

        public async Task<Student?> GetByCodeAsync(string studentCode) =>
            await _dbSet.FirstOrDefaultAsync(s => s.StudentCode == studentCode);

        public async Task<Student?> GetWithEmbeddingsAsync(Guid id) =>
            await _dbSet.Include(s => s.FaceEmbeddings)
                        .Include(s => s.Classroom)
                        .FirstOrDefaultAsync(s => s.Id == id);

        public async Task<List<Student>> GetActiveByClassroomAsync(Guid classroomId) =>
            await _dbSet.Where(s => s.ClassroomId == classroomId && s.BiometricConsent && s.BiometricActive)
                        .Include(s => s.FaceEmbeddings)
                        .ToListAsync();

        public async Task<List<Student>> GetAllActiveWithEmbeddingsAsync() =>
            await _dbSet.Where(s => s.BiometricConsent && s.BiometricActive)
                        .Include(s => s.FaceEmbeddings)
                        .Include(s => s.Classroom)
                        .ToListAsync();
    }

    public interface IAttendanceRecordRepository : IGenericRepository<AttendanceRecord>
    {
        Task<AttendanceRecord?> GetBySessionAndStudentAsync(Guid sessionId, Guid studentId);
        Task<List<AttendanceRecord>> GetPendingReviewsAsync();
        Task<List<AttendanceRecord>> GetBySessionAsync(Guid sessionId);
    }

    public class AttendanceRecordRepository : GenericRepository<AttendanceRecord>, IAttendanceRecordRepository
    {
        public AttendanceRecordRepository(AppDbContext context) : base(context) { }

        public async Task<AttendanceRecord?> GetBySessionAndStudentAsync(Guid sessionId, Guid studentId) =>
            await _dbSet.FirstOrDefaultAsync(r => r.SessionId == sessionId && r.StudentId == studentId);

        public async Task<List<AttendanceRecord>> GetPendingReviewsAsync() =>
            await _dbSet.Where(r => r.Decision == Core.Enums.DecisionStatus.PendingReview && r.Review == Core.Enums.ReviewStatus.Pending)
                        .Include(r => r.Student)
                        .ThenInclude(s => s.Classroom)
                        .OrderByDescending(r => r.Timestamp)
                        .ToListAsync();

        public async Task<List<AttendanceRecord>> GetBySessionAsync(Guid sessionId) =>
            await _dbSet.Where(r => r.SessionId == sessionId)
                        .Include(r => r.Student)
                        .ToListAsync();
    }

    public interface IAttendanceSessionRepository : IGenericRepository<AttendanceSession>
    {
        Task<AttendanceSession?> GetWithDetailsAsync(Guid id);
        Task<List<AttendanceSession>> GetAllWithDetailsAsync();
        Task<List<AttendanceSession>> GetActiveOpenSessionsAsync();
        Task<(int absentCount, int totalSessions)> GetStudentAbsenceStatsAsync(Guid studentId, Guid courseShiftId);
    }

    public class AttendanceSessionRepository : GenericRepository<AttendanceSession>, IAttendanceSessionRepository
    {
        public AttendanceSessionRepository(AppDbContext context) : base(context) { }

        public async Task<AttendanceSession?> GetWithDetailsAsync(Guid id) =>
            await _dbSet.Include(s => s.CourseShift)
                        .ThenInclude(cs => cs.Classroom)
                        .ThenInclude(c => c.Students)
                        .Include(s => s.Records)
                        .ThenInclude(r => r.Student)
                        .FirstOrDefaultAsync(s => s.Id == id);

        public async Task<List<AttendanceSession>> GetAllWithDetailsAsync() =>
            await _dbSet.Include(s => s.CourseShift)
                        .ThenInclude(cs => cs.Classroom)
                        .ThenInclude(c => c.Students)
                        .Include(s => s.Records)
                        .OrderByDescending(s => s.CreatedAt)
                        .ToListAsync();

        public async Task<List<AttendanceSession>> GetActiveOpenSessionsAsync() =>
            await _dbSet.Where(s => s.Status == Core.Enums.SessionStatus.Open)
                        .Include(s => s.CourseShift)
                        .ThenInclude(cs => cs.Classroom)
                        .ThenInclude(c => c.Students)
                        .Include(s => s.Records)
                        .ToListAsync();

        public async Task<(int absentCount, int totalSessions)> GetStudentAbsenceStatsAsync(Guid studentId, Guid courseShiftId)
        {
            var sessions = await _dbSet.Where(s => s.CourseShiftId == courseShiftId && s.Status == Core.Enums.SessionStatus.Closed)
                                       .Include(s => s.Records)
                                       .ToListAsync();

            int totalSessions = sessions.Count;
            if (totalSessions == 0) return (0, 0);

            int absentCount = sessions.Count(s => !s.Records.Any(r => r.StudentId == studentId && r.Decision == Core.Enums.DecisionStatus.Present));
            return (absentCount, totalSessions);
        }
    }

    public interface IClassroomRepository : IGenericRepository<Classroom>
    {
        Task<List<Classroom>> GetAllWithStudentsAsync();
    }

    public class ClassroomRepository : GenericRepository<Classroom>, IClassroomRepository
    {
        public ClassroomRepository(AppDbContext context) : base(context) { }

        public async Task<List<Classroom>> GetAllWithStudentsAsync() =>
            await _dbSet.Include(c => c.Students).ToListAsync();
    }
}

