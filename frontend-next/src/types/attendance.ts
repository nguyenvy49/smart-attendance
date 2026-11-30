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
