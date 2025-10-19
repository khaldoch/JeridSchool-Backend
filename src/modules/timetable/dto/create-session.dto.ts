import { ApiProperty } from '@nestjs/swagger';
import {
  IsUUID,
  IsString,
  IsDateString,
  IsEnum,
  IsOptional,
} from 'class-validator';
import { SessionStatus } from '../entities/session.entity';

export class CreateSessionDto {
  @ApiProperty({ description: 'Teacher ID' })
  @IsUUID()
  teacherId: string;

  @ApiProperty({ description: 'Teacher Name', required: false })
  @IsOptional()
  @IsString()
  teacherName?: string;

  @ApiProperty({ description: 'Class name (e.g., "Grade 1 A")' })
  @IsString()
  className: string;

  @ApiProperty({ description: 'Class ID', required: false })
  @IsOptional()
  @IsUUID()
  classId?: string;

  @ApiProperty({ description: 'Subject name' })
  @IsString()
  subjectName: string;

  @ApiProperty({ description: 'Subject ID', required: false })
  @IsOptional()
  @IsUUID()
  subjectId?: string;

  @ApiProperty({ description: 'Day of week (e.g., "Monday")' })
  @IsString()
  day: string;

  @ApiProperty({ description: 'Time slot (e.g., "08:00 => 08:45")' })
  @IsString()
  timeSlot: string;

  @ApiProperty({ description: 'Date of the session (YYYY-MM-DD)' })
  @IsDateString()
  date: string;

  @ApiProperty({
    enum: SessionStatus,
    enumName: 'SessionStatus',
    required: false,
  })
  @IsOptional()
  @IsEnum(SessionStatus)
  status?: SessionStatus;

  @ApiProperty({ description: 'Notes about the session', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    description: 'Timetable entry ID this session is based on',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  timetableEntryId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  createdBy?: string;

  @ApiProperty({ description: 'Establishment ID', required: false })
  @IsOptional()
  @IsUUID()
  etablissementId?: string;
}
