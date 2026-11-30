import { EntityId } from './common';

export type FaceAngleId = 'front' | 'left_30' | 'right_30' | 'tilt_up' | 'tilt_down';

export interface FaceAngleConfig {
  id: FaceAngleId;
  label: string;
  description: string;
  degree: string;
}

export interface QualityCheckResult {
  sharpness: number;
  brightness: number;
  passed: boolean;
}

export interface FaceEnrollmentAngleDto {
  studentId: EntityId;
  angleName: FaceAngleId | string;
  imageBase64: string;
}
