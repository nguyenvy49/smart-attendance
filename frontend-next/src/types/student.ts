import { EntityId, IsoDateString } from './common';

export interface Student {
  id: EntityId;
  studentCode: string;
  fullName: string;
  email: string;
  phone: string;
  classroomId: EntityId;
  classCode: string;
  biometricConsent: boolean;
  biometricActive: boolean;
  enrolledAnglesCount: number;
  createdAt?: IsoDateString;
}

export interface CreateStudentDto {
  studentCode: string;
  fullName: string;
  email?: string;
  phone?: string;
  classroomId: EntityId;
}

export interface ConsentRequestDto {
  studentId: EntityId;
  grantConsent: boolean;
}

export type BiometricConsentFilter = 'all' | 'active' | 'revoked' | 'unregistered';
