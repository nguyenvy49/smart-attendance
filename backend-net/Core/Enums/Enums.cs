namespace SmartAttendance.Core.Enums
{
    public enum UserRole
    {
        Admin = 1,
        Lecturer = 2,
        Student = 3
    }

    public enum SessionStatus
    {
        Open = 1,
        Closed = 2
    }

    public enum DecisionStatus
    {
        Present = 1,        // Tier 1 (High >= 0.75 & Liveness >= 0.70)
        PendingReview = 2,  // Tier 2 (0.55 <= Sim < 0.75 OR Liveness failed)
        Rejected = 3,       // Tier 3 (Sim < 0.55)
        Absent = 4          // Auto-marked when session closes without check-in
    }

    public enum ReviewStatus
    {
        AutoApproved = 1,
        Pending = 2,
        ApprovedByLecturer = 3,
        RejectedByLecturer = 4
    }
}

