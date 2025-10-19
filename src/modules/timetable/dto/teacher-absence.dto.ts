import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsDate } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO for marking a teacher as absent and canceling sessions
 */
export class TeacherAbsenceDto {
  @ApiProperty({
    description: 'Reason for teacher absence',
    required: false,
    example: 'Sick leave',
  })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiProperty({
    description: 'Whether to cancel all sessions for the day',
    required: false,
    default: false,
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  cancelAllDaySessions?: boolean;

  @ApiProperty({
    description:
      'Date for which to cancel sessions (if cancelAllDaySessions is true)',
    required: false,
    type: Date,
    example: '2025-05-20',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  date?: Date;

  @ApiProperty({
    description: 'ID of the user who marked the teacher as absent',
    required: false,
  })
  @IsString()
  @IsOptional()
  updatedBy?: string;
}
