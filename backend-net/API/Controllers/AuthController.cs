using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using SmartAttendance.Application.DTOs;
using SmartAttendance.Core.Entities.Identity;

namespace SmartAttendance.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly SignInManager<ApplicationUser> _signInManager;
        private readonly IConfiguration _config;

        public AuthController(
            UserManager<ApplicationUser> userManager,
            SignInManager<ApplicationUser> signInManager,
            IConfiguration config)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _config = config;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var user = await _userManager.FindByNameAsync(request.Username)
                       ?? await _userManager.FindByEmailAsync(request.Username);

            if (user == null || !user.IsActive)
            {
                return Unauthorized(new { message = "Tài khoản hoặc mật khẩu không chính xác." });
            }

            var result = await _signInManager.CheckPasswordSignInAsync(user, request.Password, false);
            if (!result.Succeeded)
            {
                return Unauthorized(new { message = "Tài khoản hoặc mật khẩu không chính xác." });
            }

            var roles = await _userManager.GetRolesAsync(user);
            var primaryRole = roles.FirstOrDefault() ?? "Student";

            var token = GenerateJwtToken(user, primaryRole);

            return Ok(new AuthResponse
            {
                Token = token,
                UserId = user.Id,
                Username = user.UserName ?? "",
                FullName = user.FullName,
                Email = user.Email ?? "",
                Role = primaryRole,
                StudentId = user.StudentId
            });
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            var existing = await _userManager.FindByNameAsync(request.Username);
            if (existing != null)
            {
                return BadRequest(new { message = "Tên đăng nhập đã tồn tại." });
            }

            var user = new ApplicationUser
            {
                UserName = request.Username,
                Email = request.Email,
                FullName = request.FullName,
                EmailConfirmed = true
            };

            var createResult = await _userManager.CreateAsync(user, request.Password);
            if (!createResult.Succeeded)
            {
                return BadRequest(new { message = string.Join("; ", createResult.Errors.Select(e => e.Description)) });
            }

            await _userManager.AddToRoleAsync(user, request.Role);
            var token = GenerateJwtToken(user, request.Role);

            return Ok(new AuthResponse
            {
                Token = token,
                UserId = user.Id,
                Username = user.UserName ?? "",
                FullName = user.FullName,
                Email = user.Email ?? "",
                Role = request.Role,
                StudentId = user.StudentId
            });
        }

        [HttpGet("me")]
        public async Task<IActionResult> GetCurrentUser()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
            {
                // Fallback for easy development inspection
                var defaultUser = _userManager.Users.FirstOrDefault();
                if (defaultUser != null)
                {
                    var roles = await _userManager.GetRolesAsync(defaultUser);
                    return Ok(new
                    {
                        userId = defaultUser.Id,
                        username = defaultUser.UserName,
                        fullName = defaultUser.FullName,
                        email = defaultUser.Email,
                        role = roles.FirstOrDefault() ?? "Admin"
                    });
                }
                return Unauthorized();
            }

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null) return NotFound();

            var userRoles = await _userManager.GetRolesAsync(user);
            return Ok(new
            {
                userId = user.Id,
                username = user.UserName,
                fullName = user.FullName,
                email = user.Email,
                role = userRoles.FirstOrDefault() ?? "Student",
                studentId = user.StudentId
            });
        }

        private string GenerateJwtToken(ApplicationUser user, string role)
        {
            var jwtKey = _config["Jwt:Key"] ?? "super-secret-smart-attendance-key-999-ai-secure-2026-dotnet";
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, user.Email ?? ""),
                new Claim(ClaimTypes.Name, user.UserName ?? ""),
                new Claim(ClaimTypes.Role, role),
                new Claim("FullName", user.FullName)
            };

            var token = new JwtSecurityToken(
                claims: claims,
                expires: DateTime.UtcNow.AddDays(7),
                signingCredentials: credentials);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}

