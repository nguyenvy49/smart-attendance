import { EntityId, IsoDateString } from './common';

export enum SessionStatus {
  Pending = 0,
  Active = 1,
  Closed = 2,
}

export interface Session {
  id: EntityId;
  courseShiftId: EntityId;
  subjectCode: string;
  subjectName: string;
  classCode: string;
  roomNumber: string;
  sessionDate: IsoDateString;
  startTime: string;
  endTime: string;
  status: SessionStatus | number;
  totalPresent: number;
  totalPending: number;
  totalStudents: number;
}

export interface CourseShift {
  id: EntityId;
  classroomId: EntityId;
  subjectCode: string;
  subjectName: string;
  lecturerId: EntityId;
  roomNumber: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface StartSessionDto {
  courseShiftId: EntityId;
  sessionDate: IsoDateString;
}
