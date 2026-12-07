using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Services;
using Xunit;

namespace SmartAttendance.Tests
{
    public class AiAndNotificationServiceTests
    {
        private readonly AiServiceClient _aiClient;

        public AiAndNotificationServiceTests()
        {
            var httpClient = new HttpClient { BaseAddress = new Uri("http://localhost:8000") };
            _aiClient = new AiServiceClient(httpClient, NullLogger<AiServiceClient>.Instance);
        }

        [Fact]
        public void ComputeCosineSimilarity_IdenticalVectors_ReturnsOne()
        {
            var v = new float[] { 0.3f, 0.4f, 0.5f, -0.2f };
            var sim = _aiClient.ComputeCosineSimilarity(v, v);
            Assert.InRange(sim, 0.9999f, 1.0001f);
        }

        [Fact]
        public void ComputeCosineSimilarity_OrthogonalVectors_ReturnsZero()
        {
            var a = new float[] { 1f, 0f, 0f };
            var b = new float[] { 0f, 1f, 0f };
            var sim = _aiClient.ComputeCosineSimilarity(a, b);
            Assert.Equal(0f, sim, precision: 4);
        }

        [Fact]
        public void ComputeCosineSimilarity_OppositeVectors_ReturnsNegativeOne()
        {
            var a = new float[] { 1f, 2f, 3f };
            var b = new float[] { -1f, -2f, -3f };
            var sim = _aiClient.ComputeCosineSimilarity(a, b);
            Assert.InRange(sim, -1.0001f, -0.9999f);
        }

        [Fact]
        public void ComputeCosineSimilarity_MismatchedLengths_ReturnsZero()
        {
            var a = new float[] { 1f, 2f };
            var b = new float[] { 1f, 2f, 3f };
            Assert.Equal(0f, _aiClient.ComputeCosineSimilarity(a, b));
        }

        [Fact]
        public async Task NotificationService_WithoutSmtpOrTelegramConfig_FallsBackGracefully()
        {
            var config = new ConfigurationBuilder().AddInMemoryCollection().Build();
            var notificationService = new NotificationService(NullLogger<NotificationService>.Instance, config);

            var summary = new SessionCloseSummaryDto
            {
                SessionId = Guid.NewGuid(),
                SubjectName = "Thị giác Máy tính",
                SubjectCode = "IT4010",
                ClassCode = "21DTH01",
                ClassName = "CNPM K21",
                RoomNumber = "Lab-A201",
                SessionDate = DateTime.UtcNow.Date,
                TotalStudents = 30,
                TotalPresent = 28,
                TotalAbsent = 2,
                AttendanceRate = 93.3
            };

            var sentSummary = await notificationService.SendSessionCloseSummaryEmailAsync(summary);
            var sentAlert = await notificationService.SendAbsenceWarningAlertAsync(
                new AbsentStudentDto
                {
                    StudentId = Guid.NewGuid(),
                    StudentCode = "21110001",
                    FullName = "Nguyễn Văn A",
                    CumulativeAbsenceCount = 3,
                    TotalSessionsCount = 10,
                    AbsenceRate = 30.0,
                    IsHighRisk = true
                },
                "Thị giác Máy tính",
                DateTime.UtcNow.Date);

            Assert.True(sentSummary);
            Assert.True(sentAlert);
        }
    }
}
