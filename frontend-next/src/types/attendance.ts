import { EntityId, IsoDateString } from './common';

export enum AttendanceDecision {
  Rejected = 0,
  Verified = 1,
  PendingReview = 2,
  SpoofDetected = 3,
}

export enum AttendanceReviewStatus {
  None = 0,
  Pending = 1,
  Approved = 2,
  Rejected = 3,
}

export interface AttendanceResult {
  success: boolean;
  decision: AttendanceDecision | number;
  reviewStatus: AttendanceReviewStatus | number;
  studentId?: EntityId;
  studentCode?: string;
  fullName?: string;
  similarityScore: number;
  livenessScore: number;
  message: string;
  timestamp?: string;
}

export interface AttendanceFrameRequest {
  sessionId: EntityId;
  imageBase64: string;
  qrToken?: string;
  latitude?: number;
  longitude?: number;
}

export interface ManualCheckInDto {
  sessionId: EntityId;
  studentCode: string;
  reason: string;
}

export interface AttendanceRecord {
  id: EntityId;
  sessionId: EntityId;
  studentId: EntityId;
  studentCode: string;
  fullName: string;
  timestamp: IsoDateString;
  similarityScore: number;
  livenessScore: number;
  isVerified: boolean;
  isManualCheckIn: boolean;
  reviewStatus: AttendanceReviewStatus;
}

export interface OpenGateAttendanceResult {
  success: boolean;
  decision: number;
  reviewStatus: number;
  studentId?: EntityId;
  studentCode?: string;
  fullName?: string;
  classCode?: string;
  className?: string;
  similarityScore: number;
  livenessScore: number;
  assignedSessionId?: EntityId;
  subjectName?: string;
  roomNumber?: string;
  checkInType: 'SESSION_CHECKIN' | 'CAMPUS_GATE_PASS';
  message: string;
}

export interface AbsentStudent {
  studentId: EntityId;
  studentCode: string;
  fullName: string;
  email: string;
  cumulativeAbsenceCount: number;
  totalSessionsCount: number;
  absenceRate: number;
  isHighRisk: boolean;
}

export interface SessionCloseSummary {
  sessionId: EntityId;
  subjectName: string;
  subjectCode: string;
  classCode: string;
  className: string;
  roomNumber: string;
  sessionDate: IsoDateString;
  totalStudents: number;
  totalPresent: number;
  totalAbsent: number;
  totalPending: number;
  attendanceRate: number;
  absentStudents: AbsentStudent[];
  highRiskStudents: AbsentStudent[];
  alertsDispatched: number;
  message: string;
}
