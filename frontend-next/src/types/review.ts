import { EntityId, IsoDateString } from './common';

export interface PendingReview {
  recordId: EntityId;
  sessionId: EntityId;
  studentId: EntityId;
  studentCode: string;
  fullName: string;
  classCode: string;
  similarityScore: number;
  livenessScore: number;
  evidenceImagePath?: string;
  timestamp: IsoDateString;
  notes?: string;
}

export interface ReviewDecisionDto {
  recordId: EntityId;
  approved: boolean;
  reason?: string;
}
