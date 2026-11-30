using ClosedXML.Excel;
using Microsoft.EntityFrameworkCore;
using SmartAttendance.Application.Interfaces;
using SmartAttendance.Core.Entities;
using SmartAttendance.DataAccess;

namespace SmartAttendance.Services
{
    public class ExportService : IExportService
    {
        private readonly AppDbContext _db;

        public ExportService(AppDbContext db)
        {
            _db = db;
        }

        public async Task<byte[]> ExportSessionAttendanceToExcelAsync(Guid sessionId)
        {
            var session = await _db.AttendanceSessions
                .Include(s => s.CourseShift)
                .ThenInclude(cs => cs.Classroom)
                .Include(s => s.Records)
                .ThenInclude(r => r.Student)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null) throw new ArgumentException("Session not found");

            using var workbook = new XLWorkbook();
            var worksheet = workbook.Worksheets.Add("BaoCaoDiemDanh");

            worksheet.Cell(1, 1).Value = "BÁO CÁO ĐIỂM DANH SINH TRẮC HỌC THÔNG MINH";
            worksheet.Cell(1, 1).Style.Font.Bold = true;
            worksheet.Cell(1, 1).Style.Font.FontSize = 16;
            worksheet.Range(1, 1, 1, 7).Merge();

            worksheet.Cell(2, 1).Value = $"Môn học: {session.CourseShift?.SubjectName} ({session.CourseShift?.SubjectCode})";
            worksheet.Cell(3, 1).Value = $"Lớp: {session.CourseShift?.Classroom?.ClassName} ({session.CourseShift?.Classroom?.ClassCode})";
            worksheet.Cell(4, 1).Value = $"Ngày: {session.SessionDate:dd/MM/yyyy} - Giờ: {session.StartTime} đến {session.EndTime}";

            string[] headers = { "STT", "Mã SV", "Họ và tên", "Thời gian", "Độ khớp (%)", "Liveness", "Kết quả" };
            for (int i = 0; i < headers.Length; i++)
            {
                var cell = worksheet.Cell(6, i + 1);
                cell.Value = headers[i];
                cell.Style.Font.Bold = true;
                cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#4F46E5");
                cell.Style.Font.FontColor = XLColor.White;
                cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            }

            int row = 7;
            int stt = 1;
            foreach (var record in session.Records.OrderBy(r => r.Student?.StudentCode))
            {
                worksheet.Cell(row, 1).Value = stt++;
                worksheet.Cell(row, 2).Value = record.Student?.StudentCode ?? "";
                worksheet.Cell(row, 3).Value = record.Student?.FullName ?? "";
                worksheet.Cell(row, 4).Value = record.Timestamp.ToLocalTime().ToString("HH:mm:ss");
                worksheet.Cell(row, 5).Value = $"{record.ConfidenceScore * 100:F1}%";
                worksheet.Cell(row, 6).Value = $"{record.LivenessScore * 100:F1}%";
                worksheet.Cell(row, 7).Value = record.Decision.ToString();

                if (record.Decision == Core.Enums.DecisionStatus.Present)
                {
                    worksheet.Cell(row, 7).Style.Font.FontColor = XLColor.Green;
                }
                else if (record.Decision == Core.Enums.DecisionStatus.PendingReview)
                {
                    worksheet.Cell(row, 7).Style.Font.FontColor = XLColor.Orange;
                }
                else
                {
                    worksheet.Cell(row, 7).Style.Font.FontColor = XLColor.Red;
                }

                row++;
            }

            worksheet.Columns().AdjustToContents();

            using var stream = new MemoryStream();
            workbook.SaveAs(stream);
            return stream.ToArray();
        }

        public async Task<byte[]> ExportClassAttendanceSummaryToExcelAsync(Guid classroomId)
        {
            var classroom = await _db.Classrooms
                .Include(c => c.Students)
                .ThenInclude(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(c => c.Id == classroomId);

            if (classroom == null) throw new ArgumentException("Classroom not found");

            using var workbook = new XLWorkbook();
            var ws = workbook.Worksheets.Add("TongKetChuyenCan");

            ws.Cell(1, 1).Value = $"BẢNG TỔNG KẾT CHUYÊN CẦN - LỚP {classroom.ClassCode}";
            ws.Cell(1, 1).Style.Font.Bold = true;
            ws.Cell(1, 1).Style.Font.FontSize = 14;

            string[] headers = { "STT", "Mã SV", "Họ và tên", "Email", "Số buổi có mặt", "Consent Face AI" };
            for (int i = 0; i < headers.Length; i++)
            {
                var cell = ws.Cell(3, i + 1);
                cell.Value = headers[i];
                cell.Style.Font.Bold = true;
                cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#1E293B");
                cell.Style.Font.FontColor = XLColor.White;
            }

            int row = 4;
            int stt = 1;
            foreach (var st in classroom.Students.OrderBy(s => s.StudentCode))
            {
                ws.Cell(row, 1).Value = stt++;
                ws.Cell(row, 2).Value = st.StudentCode;
                ws.Cell(row, 3).Value = st.FullName;
                ws.Cell(row, 4).Value = st.Email;
                ws.Cell(row, 5).Value = st.AttendanceRecords.Count(r => r.Decision == Core.Enums.DecisionStatus.Present);
                ws.Cell(row, 6).Value = st.BiometricConsent ? "Đã đồng ý" : "Chưa cấp quyền";
                row++;
            }

            ws.Columns().AdjustToContents();

            using var stream = new MemoryStream();
            workbook.SaveAs(stream);
            return stream.ToArray();
        }

        public async Task<int> ImportStudentsFromExcelAsync(Guid classroomId, Stream excelStream)
        {
            using var workbook = new XLWorkbook(excelStream);
            var ws = workbook.Worksheet(1);
            int row = 2;
            int count = 0;

            while (!ws.Cell(row, 1).IsEmpty())
            {
                string studentCode = ws.Cell(row, 1).GetString().Trim();
                string fullName = ws.Cell(row, 2).GetString().Trim();
                string email = ws.Cell(row, 3).GetString().Trim();
                string phone = ws.Cell(row, 4).GetString().Trim();

                if (!string.IsNullOrEmpty(studentCode) && !string.IsNullOrEmpty(fullName))
                {
                    var existing = await _db.Students.FirstOrDefaultAsync(s => s.StudentCode == studentCode);
                    if (existing == null)
                    {
                        var student = new Student
                        {
                            ClassroomId = classroomId,
                            StudentCode = studentCode,
                            FullName = fullName,
                            Email = email,
                            Phone = phone,
                            BiometricConsent = false,
                            BiometricActive = false
                        };
                        _db.Students.Add(student);
                        count++;
                    }
                }
                row++;
            }

            await _db.SaveChangesAsync();
            return count;
        }
    }
}
