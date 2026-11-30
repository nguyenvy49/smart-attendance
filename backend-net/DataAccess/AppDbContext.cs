using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using SmartAttendance.Core.Entities;
using SmartAttendance.Core.Entities.Identity;

namespace SmartAttendance.DataAccess
{
    public class AppDbContext : IdentityDbContext<
        ApplicationUser, 
        ApplicationRole, 
        Guid, 
        IdentityUserClaim<Guid>, 
        IdentityUserRole<Guid>, 
        IdentityUserLogin<Guid>, 
        IdentityRoleClaim<Guid>, 
        IdentityUserToken<Guid>>
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<Classroom> Classrooms => Set<Classroom>();
        public DbSet<CourseShift> CourseShifts => Set<CourseShift>();
        public DbSet<Student> Students => Set<Student>();
        public DbSet<FaceEmbedding> FaceEmbeddings => Set<FaceEmbedding>();
        public DbSet<AttendanceSession> AttendanceSessions => Set<AttendanceSession>();
        public DbSet<AttendanceRecord> AttendanceRecords => Set<AttendanceRecord>();
        public DbSet<AbsenceExplanation> AbsenceExplanations => Set<AbsenceExplanation>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
        public DbSet<SystemSetting> SystemSettings => Set<SystemSetting>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure Guid Primary Keys for Identity Tables
            modelBuilder.Entity<ApplicationUser>(b =>
            {
                b.ToTable("Users");
                b.HasOne(u => u.Student)
                 .WithMany()
                 .HasForeignKey(u => u.StudentId)
                 .OnDelete(DeleteBehavior.SetNull);
            });

            modelBuilder.Entity<ApplicationRole>(b => b.ToTable("Roles"));
            modelBuilder.Entity<IdentityUserRole<Guid>>(b => b.ToTable("UserRoles"));
            modelBuilder.Entity<IdentityUserClaim<Guid>>(b => b.ToTable("UserClaims"));
            modelBuilder.Entity<IdentityUserLogin<Guid>>(b => b.ToTable("UserLogins"));
            modelBuilder.Entity<IdentityRoleClaim<Guid>>(b => b.ToTable("RoleClaims"));
            modelBuilder.Entity<IdentityUserToken<Guid>>(b => b.ToTable("UserTokens"));

            // Student code unique
            modelBuilder.Entity<Student>()
                .HasIndex(s => s.StudentCode)
                .IsUnique();

            // Classroom code unique
            modelBuilder.Entity<Classroom>()
                .HasIndex(c => c.ClassCode)
                .IsUnique();

            // AttendanceRecord index for fast query by session & student
            modelBuilder.Entity<AttendanceRecord>()
                .HasIndex(r => new { r.SessionId, r.StudentId });

            // Relationships
            modelBuilder.Entity<Student>()
                .HasOne(s => s.Classroom)
                .WithMany(c => c.Students)
                .HasForeignKey(s => s.ClassroomId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<CourseShift>()
                .HasOne(cs => cs.Classroom)
                .WithMany(c => c.CourseShifts)
                .HasForeignKey(cs => cs.ClassroomId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<FaceEmbedding>()
                .HasOne(fe => fe.Student)
                .WithMany(s => s.FaceEmbeddings)
                .HasForeignKey(fe => fe.StudentId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<AttendanceRecord>()
                .HasOne(ar => ar.Session)
                .WithMany(s => s.Records)
                .HasForeignKey(ar => ar.SessionId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<AttendanceRecord>()
                .HasOne(ar => ar.Student)
                .WithMany(s => s.AttendanceRecords)
                .HasForeignKey(ar => ar.StudentId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
