using Microsoft.EntityFrameworkCore.Storage;
using SmartAttendance.Core.Entities;
using SmartAttendance.DataAccess.Repositories;

namespace SmartAttendance.DataAccess.UnitOfWork
{
    public interface IUnitOfWork : IDisposable
    {
        IStudentRepository StudentRepository { get; }
        IAttendanceRecordRepository AttendanceRecordRepository { get; }
        IAttendanceSessionRepository AttendanceSessionRepository { get; }
        IClassroomRepository ClassroomRepository { get; }
        IGenericRepository<CourseShift> CourseShiftRepository { get; }
        IGenericRepository<FaceEmbedding> FaceEmbeddingRepository { get; }
        IGenericRepository<AbsenceExplanation> AbsenceExplanationRepository { get; }
        IGenericRepository<AuditLog> AuditLogRepository { get; }
        IGenericRepository<SystemSetting> SystemSettingRepository { get; }

        Task<int> CompleteAsync();
        int Complete();
        Task<IDbContextTransaction> BeginTransactionAsync();
        Task CommitAsync();
        Task RollbackAsync();
    }

    public class UnitOfWork : IUnitOfWork
    {
        private readonly AppDbContext _context;
        private IDbContextTransaction? _transaction;

        private IStudentRepository? _studentRepository;
        private IAttendanceRecordRepository? _attendanceRecordRepository;
        private IAttendanceSessionRepository? _attendanceSessionRepository;
        private IClassroomRepository? _classroomRepository;
        private IGenericRepository<CourseShift>? _courseShiftRepository;
        private IGenericRepository<FaceEmbedding>? _faceEmbeddingRepository;
        private IGenericRepository<AbsenceExplanation>? _absenceExplanationRepository;
        private IGenericRepository<AuditLog>? _auditLogRepository;
        private IGenericRepository<SystemSetting>? _systemSettingRepository;

        public UnitOfWork(AppDbContext context)
        {
            _context = context;
        }

        public IStudentRepository StudentRepository =>
            _studentRepository ??= new StudentRepository(_context);

        public IAttendanceRecordRepository AttendanceRecordRepository =>
            _attendanceRecordRepository ??= new AttendanceRecordRepository(_context);

        public IAttendanceSessionRepository AttendanceSessionRepository =>
            _attendanceSessionRepository ??= new AttendanceSessionRepository(_context);

        public IClassroomRepository ClassroomRepository =>
            _classroomRepository ??= new ClassroomRepository(_context);

        public IGenericRepository<CourseShift> CourseShiftRepository =>
            _courseShiftRepository ??= new GenericRepository<CourseShift>(_context);

        public IGenericRepository<FaceEmbedding> FaceEmbeddingRepository =>
            _faceEmbeddingRepository ??= new GenericRepository<FaceEmbedding>(_context);

        public IGenericRepository<AbsenceExplanation> AbsenceExplanationRepository =>
            _absenceExplanationRepository ??= new GenericRepository<AbsenceExplanation>(_context);

        public IGenericRepository<AuditLog> AuditLogRepository =>
            _auditLogRepository ??= new GenericRepository<AuditLog>(_context);

        public IGenericRepository<SystemSetting> SystemSettingRepository =>
            _systemSettingRepository ??= new GenericRepository<SystemSetting>(_context);

        public async Task<int> CompleteAsync() => await _context.SaveChangesAsync();

        public int Complete() => _context.SaveChanges();

        public async Task<IDbContextTransaction> BeginTransactionAsync()
        {
            _transaction = await _context.Database.BeginTransactionAsync();
            return _transaction;
        }

        public async Task CommitAsync()
        {
            try
            {
                await _context.SaveChangesAsync();
                if (_transaction != null)
                {
                    await _transaction.CommitAsync();
                }
            }
            finally
            {
                if (_transaction != null)
                {
                    await _transaction.DisposeAsync();
                    _transaction = null;
                }
            }
        }

        public async Task RollbackAsync()
        {
            if (_transaction != null)
            {
                await _transaction.RollbackAsync();
                await _transaction.DisposeAsync();
                _transaction = null;
            }
        }

        public void Dispose()
        {
            _transaction?.Dispose();
            _context.Dispose();
        }
    }
}

