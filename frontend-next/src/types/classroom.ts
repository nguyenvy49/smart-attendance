import { EntityId } from './common';

export interface Classroom {
  id: EntityId;
  classCode: string;
  className: string;
  academicYear: string;
  faculty: string;
  studentCount: number;
}

export interface CreateClassroomDto {
  classCode: string;
  className: string;
  academicYear: string;
  faculty: string;
}
