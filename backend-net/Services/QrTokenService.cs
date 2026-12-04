using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.Services
{
    public class QrTokenService : IQrTokenService
    {
        private readonly byte[] _secretKey;

        public QrTokenService(IConfiguration configuration)
        {
            var keyStr = configuration["Jwt:Key"] ?? "super-secret-smart-attendance-key-999-ai-secure-2026-dotnet";
            _secretKey = Encoding.UTF8.GetBytes(keyStr);
        }

        public DynamicQrTokenDto GenerateDynamicToken(Guid sessionId, int validitySeconds = 25)
        {
            var now = DateTimeOffset.UtcNow;
            var timestamp = now.ToUnixTimeSeconds();
            var salt = Guid.NewGuid().ToString("N")[..8];

            var rawPayload = $"{sessionId:N}:{timestamp}:{salt}";
            var hmacHex = ComputeHmac(rawPayload);

            var fullToken = $"{rawPayload}:{hmacHex}";
            var encodedToken = Convert.ToBase64String(Encoding.UTF8.GetBytes(fullToken));

            return new DynamicQrTokenDto
            {
                SessionId = sessionId,
                Token = encodedToken,
                Timestamp = timestamp,
                ExpiresInSeconds = validitySeconds,
                ValidUntil = now.AddSeconds(validitySeconds).UtcDateTime,
                SecurityMode = "DYNAMIC_TOTP_HMAC256"
            };
        }

        public bool ValidateDynamicToken(Guid sessionId, string token, out string? errorMessage)
        {
            errorMessage = null;

            if (string.IsNullOrWhiteSpace(token))
            {
                errorMessage = "Thiếu mã xác thực bảo mật QR.";
                return false;
            }

            try
            {
                var decodedBytes = Convert.FromBase64String(token);
                var fullToken = Encoding.UTF8.GetString(decodedBytes);

                var parts = fullToken.Split(':');
                if (parts.Length != 4)
                {
                    errorMessage = "Định dạng mã QR không hợp lệ.";
                    return false;
                }

                var tokenSessionIdStr = parts[0];
                if (!long.TryParse(parts[1], out var timestamp))
                {
                    errorMessage = "Dữ liệu thời gian của mã QR không hợp lệ.";
                    return false;
                }

                var salt = parts[2];
                var signature = parts[3];

                if (!Guid.TryParse(tokenSessionIdStr, out var tokenSessionId) || tokenSessionId != sessionId)
                {
                    errorMessage = "Mã QR không khớp với phiên điểm danh của phòng học hiện tại.";
                    return false;
                }

                // Verify HMAC Signature
                var expectedPayload = $"{tokenSessionId:N}:{timestamp}:{salt}";
                var expectedSignature = ComputeHmac(expectedPayload);

                if (!CryptographicOperations.FixedTimeEquals(
                    Encoding.UTF8.GetBytes(signature),
                    Encoding.UTF8.GetBytes(expectedSignature)))
                {
                    errorMessage = "Chữ ký bảo mật mã QR không hợp lệ hoặc đã bị chỉnh sửa.";
                    return false;
                }

                // Check Time Drift (Allowed tolerance: 30 seconds to prevent proxy attendance)
                var currentEpoch = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                var ageSeconds = currentEpoch - timestamp;

                if (ageSeconds > 30)
                {
                    errorMessage = $"Mã QR đã hết hạn ({ageSeconds}s trước). Vui lòng quét trực tiếp mã QR động đang hiển thị trên màn hình lớp học.";
                    return false;
                }

                if (ageSeconds < -5)
                {
                    errorMessage = "Thời gian trên thiết bị không đồng bộ với máy chủ.";
                    return false;
                }

                return true;
            }
            catch (Exception)
            {
                errorMessage = "Lỗi giải mã mã QR bảo mật.";
                return false;
            }
        }

        private string ComputeHmac(string payload)
        {
            using var hmac = new HMACSHA256(_secretKey);
            var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
            return Convert.ToHexString(hash).ToLowerInvariant();
        }
    }
}
