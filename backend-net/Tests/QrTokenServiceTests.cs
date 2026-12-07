using Microsoft.Extensions.Configuration;
using SmartAttendance.Services;
using Xunit;

namespace SmartAttendance.Tests
{
    public class QrTokenServiceTests
    {
        private readonly QrTokenService _service;

        public QrTokenServiceTests()
        {
            var config = new ConfigurationBuilder()
                .AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Jwt:Key"] = "unit-test-secret-key-for-hmac-sha256-smart-attendance-2026"
                })
                .Build();
            _service = new QrTokenService(config);
        }

        [Fact]
        public void GenerateAndValidate_ValidToken_ReturnsTrue()
        {
            var sessionId = Guid.NewGuid();
            var dto = _service.GenerateDynamicToken(sessionId, validitySeconds: 20);

            Assert.Equal(sessionId, dto.SessionId);
            Assert.False(string.IsNullOrWhiteSpace(dto.Token));
            Assert.Equal("DYNAMIC_TOTP_HMAC256", dto.SecurityMode);

            var isValid = _service.ValidateDynamicToken(sessionId, dto.Token, out var error);

            Assert.True(isValid);
            Assert.Null(error);
        }

        [Fact]
        public void Validate_WrongSessionId_ReturnsFalse()
        {
            var sessionA = Guid.NewGuid();
            var sessionB = Guid.NewGuid();
            var dto = _service.GenerateDynamicToken(sessionA);

            var isValid = _service.ValidateDynamicToken(sessionB, dto.Token, out var error);

            Assert.False(isValid);
            Assert.False(string.IsNullOrWhiteSpace(error));
        }

        [Fact]
        public void Validate_TamperedToken_ReturnsFalse()
        {
            var sessionId = Guid.NewGuid();
            var dto = _service.GenerateDynamicToken(sessionId);
            var tampered = dto.Token.Substring(0, dto.Token.Length - 4) + "AAAA";

            var isValid = _service.ValidateDynamicToken(sessionId, tampered, out var error);

            Assert.False(isValid);
            Assert.False(string.IsNullOrWhiteSpace(error));
        }

        [Fact]
        public void Validate_InvalidBase64_ReturnsFalse()
        {
            var isValid = _service.ValidateDynamicToken(Guid.NewGuid(), "not-a-valid-token!!!", out var error);

            Assert.False(isValid);
            Assert.False(string.IsNullOrWhiteSpace(error));
        }
    }
}
