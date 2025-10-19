import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsUUID,
  IsDateString,
  IsOptional,
  IsString,
} from 'class-validator';
import { AttendanceStatus } from '../entities/attendance.entity';

export class CreateAttendanceDto {
  @ApiProperty({ description: 'Student ID' })
  @IsUUID()
  studentId: string;

  @ApiProperty({
    description: 'Class name (e.g., "Grade 1 A")',
    required: false,
  })
  @IsOptional()
  @IsString()
  className?: string;

  @ApiProperty({ description: 'Subject name', required: false })
  @IsOptional()
  @IsString()
  subjectName?: string;

  @ApiProperty({ description: 'Day of week (e.g., "Monday")', required: false })
  @IsOptional()
  @IsString()
  day?: string;

  @ApiProperty({
    description: 'Time slot (e.g., "08:00 => 08:45")',
    required: false,
  })
  @IsOptional()
  @IsString()
  timeSlot?: string;

  @ApiProperty({ description: 'Date of the attendance record' })
  @IsDateString()
  date: string;

  @ApiProperty({ enum: AttendanceStatus, enumName: 'AttendanceStatus' })
  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;

  @ApiProperty({
    description: 'Notes for the attendance record',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    description: 'Timetable Entry ID this attendance record is associated with',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  timetableEntryId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  createdBy?: string;

  @ApiProperty({ description: 'Etablissement ID', required: false })
  @IsOptional()
  @IsUUID()
  etablissementId?: string;
}
