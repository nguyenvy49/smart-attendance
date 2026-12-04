using Microsoft.AspNetCore.Identity;

namespace SmartAttendance.Core.Entities.Identity
{
    public class ApplicationRole : IdentityRole<Guid>
    {
        public ApplicationRole() : base() { }
        public ApplicationRole(string roleName) : base(roleName) { }
        public string? Description { get; set; }
    }
}
