import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsString,
  ValidateNested,
  IsEnum,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';
import { AttendanceStatus } from '../entities/attendance.entity';

export class StudentAttendanceRecord {
  @ApiProperty()
  @IsString()
  studentId: string;

  @ApiProperty({ enum: AttendanceStatus, enumName: 'AttendanceStatus' })
  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class SessionAttendanceDto {
  @ApiProperty({ description: 'Class name (e.g., "Grade 1 A")' })
  @IsString()
  className: string;

  @ApiProperty({ description: 'Subject name' })
  @IsString()
  subject: string;

  @ApiProperty({ description: 'Day of week (e.g., "Monday")' })
  @IsString()
  day: string;

  @ApiProperty({ description: 'Time slot (e.g., "08:00 => 08:45")' })
  @IsString()
  timeSlot: string;

  @ApiProperty({ description: 'Session ID (optional)', required: false })
  @IsOptional()
  @IsString()
  sessionId?: string;

  @ApiProperty({
    description: 'Timetable Entry ID this attendance record is associated with',
    required: false,
  })
  @IsOptional()
  @IsString()
  timetableEntryId?: string;

  @ApiProperty({ description: 'Date of the attendance records (YYYY-MM-DD)' })
  @IsDateString()
  date: string;

  @ApiProperty({ type: [StudentAttendanceRecord] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StudentAttendanceRecord)
  records: StudentAttendanceRecord[];

  @ApiProperty({ required: false })
  createdBy?: string;
}
