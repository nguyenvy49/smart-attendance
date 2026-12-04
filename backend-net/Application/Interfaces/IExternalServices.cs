namespace SmartAttendance.Application.Interfaces
{
    public class AiQualityResult
    {
        public bool Passed { get; set; }
        public float Sharpness { get; set; }
        public float Brightness { get; set; }
        public bool FaceDetected { get; set; }
        public int FaceCount { get; set; }
        public string? Message { get; set; }
    }

    public class AiEmbeddingResult
    {
        public bool Success { get; set; }
        public float[] Embedding { get; set; } = Array.Empty<float>();
        public float QualityScore { get; set; }
        public string? Error { get; set; }
    }

    public class AiLivenessResult
    {
        public bool IsReal { get; set; }
        public float LivenessScore { get; set; }
        public string Method { get; set; } = "fourier_texture";
        public string? Details { get; set; }
    }

    public interface IAiServiceClient
    {
        Task<AiQualityResult> AssessQualityAsync(string imageBase64);
        Task<AiEmbeddingResult> ExtractEmbeddingAsync(string imageBase64);
        Task<AiLivenessResult> VerifyPassiveLivenessAsync(string imageBase64);
        float ComputeCosineSimilarity(float[] vectorA, float[] vectorB);
    }

    public interface IBiometricCryptoService
    {
        string EncryptEmbedding(float[] embedding);
        float[] DecryptEmbedding(string encryptedPayloadBase64);
    }

    public interface IExportService
    {
        Task<byte[]> ExportSessionAttendanceToExcelAsync(Guid sessionId);
        Task<byte[]> ExportClassAttendanceSummaryToExcelAsync(Guid classroomId);
        Task<int> ImportStudentsFromExcelAsync(Guid classroomId, Stream excelStream);
    }

    public interface IQrTokenService
    {
        SmartAttendance.Application.DTOs.DynamicQrTokenDto GenerateDynamicToken(Guid sessionId, int validitySeconds = 25);
        bool ValidateDynamicToken(Guid sessionId, string token, out string? errorMessage);
    }

    public interface INotificationService
    {
        Task<bool> SendSessionCloseSummaryEmailAsync(SmartAttendance.Application.DTOs.SessionCloseSummaryDto summary, string? recipientEmail = null);
        Task<bool> SendAbsenceWarningAlertAsync(SmartAttendance.Application.DTOs.AbsentStudentDto student, string subjectName, DateTime sessionDate);
    }
}

