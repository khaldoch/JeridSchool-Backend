import { ApiProperty } from '@nestjs/swagger';
import { Attendance } from '../entities/attendance.entity';
import { StudentProfile } from '../../user-managment/student/entities/student-profile.entity';

export class TimetableInfo {
  @ApiProperty()
  className: string;

  @ApiProperty()
  subject: string;

  @ApiProperty()
  day: string;

  @ApiProperty()
  timeSlot: string;
}

// Don't extend Attendance to avoid property conflicts with getters/setters
export class AttendanceWithTimetableDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  studentId: string;

  @ApiProperty({ required: false })
  timetableEntryId?: string;

  @ApiProperty()
  className: string;

  @ApiProperty()
  subjectName: string;

  @ApiProperty()
  day: string;

  @ApiProperty()
  timeSlot: string;

  @ApiProperty()
  date: Date;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false })
  notes?: string;

  @ApiProperty({ required: false })
  reason?: string;

  @ApiProperty({ required: false })
  sessionId?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ required: false })
  createdBy?: string;

  @ApiProperty({ required: false })
  updatedBy?: string;

  @ApiProperty({ type: () => TimetableInfo })
  timetable: TimetableInfo;

  @ApiProperty({ type: () => Object })
  student: any;
}

export class SessionAttendanceGroupDto {
  @ApiProperty({ type: () => TimetableInfo })
  session: TimetableInfo;

  @ApiProperty({ type: () => Date })
  date: Date;

  @ApiProperty({ type: () => [AttendanceWithTimetableDto] })
  attendanceRecords: AttendanceWithTimetableDto[];
}
