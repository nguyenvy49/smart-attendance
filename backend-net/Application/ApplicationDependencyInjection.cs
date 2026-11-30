using Microsoft.Extensions.DependencyInjection;
using SmartAttendance.Application.AppServices;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.Application
{
    public static class ApplicationDependencyInjection
    {
        public static IServiceCollection AddApplicationServices(this IServiceCollection services)
        {
            services.AddScoped<IAttendanceAppService, AttendanceAppService>();
            services.AddScoped<IStudentAppService, StudentAppService>();
            services.AddScoped<ISessionAppService, SessionAppService>();
            services.AddScoped<IDashboardAppService, DashboardAppService>();

            return services;
        }
    }
}

