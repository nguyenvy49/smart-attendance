using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using SmartAttendance.Application;
using SmartAttendance.Core.Entities;
using SmartAttendance.Core.Entities.Identity;
using SmartAttendance.Core.Enums;
using SmartAttendance.DataAccess;
using SmartAttendance.Services;

var builder = WebApplication.CreateBuilder(args);

// 1. Database Configuration (EF Core PostgreSQL / SQLite)
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection") 
    ?? "Host=localhost;Port=5432;Database=smart_attendance;Username=postgres;Password=postgres;Include Error Detail=true";

var dbProvider = builder.Configuration["DatabaseProvider"] 
    ?? (connectionString.Contains("Host=") || connectionString.Contains("Server=") || connectionString.Contains("Port=") ? "PostgreSql" : "Sqlite");

builder.Services.AddDbContext<AppDbContext>(options =>
{
    if (dbProvider.Equals("PostgreSql", StringComparison.OrdinalIgnoreCase))
    {
        options.UseNpgsql(connectionString);
    }
    else
    {
        options.UseSqlite(connectionString);
    }
});

// 2. Identity Configuration with Guid keys
builder.Services.AddIdentity<ApplicationUser, ApplicationRole>(options =>
{
    options.Password.RequireDigit = false;
    options.Password.RequireLowercase = false;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = false;
    options.Password.RequiredLength = 6;
    options.User.RequireUniqueEmail = false;
})
.AddEntityFrameworkStores<AppDbContext>()
.AddDefaultTokenProviders();

// 3. JWT Authentication Configuration
var jwtKey = builder.Configuration["Jwt:Key"] ?? "super-secret-smart-attendance-key-999-ai-secure-2026-dotnet";
var keyBytes = Encoding.UTF8.GetBytes(jwtKey);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(keyBytes),
        ValidateIssuer = false,
        ValidateAudience = false,
        ClockSkew = TimeSpan.Zero
    };
});

// 4. CORS Policy (Allow Next.js frontend)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

// 5. Register Layered Architecture Services
builder.Services.AddDataAccessServices();
builder.Services.AddApplicationServices();
builder.Services.AddInfrastructureServices(builder.Configuration);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// 6. Swagger with JWT Support
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Smart Attendance API (Edge-Cloud)",
        Version = "v1",
        Description = "Hệ thống điểm danh thông minh nhận diện khuôn mặt tích hợp chống giả mạo (.NET Core + Next.js + Python AI)"
    });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using Bearer scheme. Example: 'Bearer {token}'",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// Enable Static Files (for evidence images)
app.UseStaticFiles();

// Swagger Documentation
app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Smart Attendance API v1");
    c.RoutePrefix = "swagger";
});

app.UseCors("AllowAll");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// 7. Seed Initial Data
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<AppDbContext>();
        context.Database.EnsureCreated();

        var roleManager = services.GetRequiredService<RoleManager<ApplicationRole>>();
        var userManager = services.GetRequiredService<UserManager<ApplicationUser>>();

        string[] roles = { "Admin", "Lecturer", "Student" };
        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new ApplicationRole(role));
            }
        }

        // Default Admin
        var adminEmail = "admin@smartattendance.edu.vn";
        var adminUser = await userManager.FindByEmailAsync(adminEmail);
        if (adminUser == null)
        {
            adminUser = new ApplicationUser
            {
                UserName = "admin",
                Email = adminEmail,
                FullName = "Hệ thống Quản trị viên",
                EmailConfirmed = true
            };
            var result = await userManager.CreateAsync(adminUser, "Admin@123456");
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(adminUser, "Admin");
            }
        }

        // Default Lecturer
        var lecturerEmail = "gv.nguyenvana@smartattendance.edu.vn";
        var lecturerUser = await userManager.FindByEmailAsync(lecturerEmail);
        if (lecturerUser == null)
        {
            lecturerUser = new ApplicationUser
            {
                UserName = "giangvien1",
                Email = lecturerEmail,
                FullName = "TS. Nguyễn Văn An",
                EmailConfirmed = true
            };
            var result = await userManager.CreateAsync(lecturerUser, "Teacher@123456");
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(lecturerUser, "Lecturer");
            }
        }

        // Default Classroom & Course Shift
        if (!await context.Classrooms.AnyAsync())
        {
            var classroom = new Classroom
            {
                ClassCode = "21DTH01",
                ClassName = "Công nghệ Phần mềm K21 - Lớp 01",
                AcademicYear = "2025-2026",
                Faculty = "Khoa Công nghệ Thông tin"
            };
            context.Classrooms.Add(classroom);
            await context.SaveChangesAsync();

            var courseShift = new CourseShift
            {
                ClassroomId = classroom.Id,
                SubjectCode = "IT4010",
                SubjectName = "Thị giác Máy tính và Trí tuệ Nhân tạo",
                LecturerId = lecturerUser.Id,
                RoomNumber = "Lab-A201",
                DayOfWeek = 2,
                StartTime = new TimeSpan(7, 30, 0),
                EndTime = new TimeSpan(11, 0, 0)
            };
            context.CourseShifts.Add(courseShift);

            // Sample Students
            var student1 = new Student
            {
                ClassroomId = classroom.Id,
                StudentCode = "21110001",
                FullName = "Trần Thị Bích",
                Email = "bich.tt@student.edu.vn",
                Phone = "0912345678",
                BiometricConsent = true,
                BiometricActive = true,
                ConsentDate = DateTime.UtcNow
            };
            var student2 = new Student
            {
                ClassroomId = classroom.Id,
                StudentCode = "21110002",
                FullName = "Lê Hoàng Long",
                Email = "long.lh@student.edu.vn",
                Phone = "0987654321",
                BiometricConsent = true,
                BiometricActive = true,
                ConsentDate = DateTime.UtcNow
            };
            context.Students.AddRange(student1, student2);
            await context.SaveChangesAsync();

            // Default Session for testing
            var session = new AttendanceSession
            {
                CourseShiftId = courseShift.Id,
                SessionDate = DateTime.UtcNow.Date,
                StartTime = new TimeSpan(7, 30, 0),
                EndTime = new TimeSpan(11, 0, 0),
                Status = SessionStatus.Open,
                OpenedByUserId = lecturerUser.Id
            };
            context.AttendanceSessions.Add(session);
            await context.SaveChangesAsync();
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Error during DB Seeding: {ex.Message}");
    }
}

app.Run();
