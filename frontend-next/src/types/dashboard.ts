import { EntityId, IsoDateString } from './common';

export interface RiskAlert {
  studentId: EntityId;
  studentCode: string;
  fullName: string;
  classCode: string;
  consecutiveAbsences: number;
  attendanceRate: number;
  alertLevel: string;
}

export interface RecentSessionStat {
  sessionId: EntityId;
  subjectName: string;
  classCode: string;
  date: IsoDateString;
  presentCount: number;
  totalCount: number;
  rate: number;
}

export interface DashboardSummary {
  totalStudents: number;
  activeSessions: number;
  overallAttendanceRate: number;
  pendingReviewsCount: number;
  riskAlerts: RiskAlert[];
  recentSessions: RecentSessionStat[];
  weeklyHeatmap?: WeeklyHeatmapItem[];
}

export interface WeeklyHeatmapItem {
  day: string;
  date: string;
  rate: number;
  sessions: number;
  present: number;
  total: number;
}
