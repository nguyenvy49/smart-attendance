using Microsoft.Extensions.DependencyInjection;
using SmartAttendance.DataAccess.Repositories;
using SmartAttendance.DataAccess.UnitOfWork;

namespace SmartAttendance.DataAccess
{
    public static class DataAccessDependencyInjection
    {
        public static IServiceCollection AddDataAccessServices(this IServiceCollection services)
        {
            services.AddScoped<IUnitOfWork, UnitOfWork.UnitOfWork>();
            services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
            services.AddScoped<IStudentRepository, StudentRepository>();
            services.AddScoped<IAttendanceRecordRepository, AttendanceRecordRepository>();
            services.AddScoped<IAttendanceSessionRepository, AttendanceSessionRepository>();
            services.AddScoped<IClassroomRepository, ClassroomRepository>();

            return services;
        }
    }
}
