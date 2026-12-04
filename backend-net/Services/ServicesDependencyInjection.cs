using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.Services
{
    public static class ServicesDependencyInjection
    {
        public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddSingleton<IBiometricCryptoService, BiometricCryptoService>();
            services.AddSingleton<IQrTokenService, QrTokenService>();
            services.AddSingleton<INotificationService, NotificationService>();

            services.AddHttpClient<IAiServiceClient, AiServiceClient>(client =>
            {
                var aiUrl = configuration["AiService:BaseUrl"] ?? "http://localhost:8000";
                client.BaseAddress = new Uri(aiUrl);
                client.Timeout = TimeSpan.FromSeconds(30);
            });

            services.AddScoped<IExportService, ExportService>();

            return services;
        }
    }
}

