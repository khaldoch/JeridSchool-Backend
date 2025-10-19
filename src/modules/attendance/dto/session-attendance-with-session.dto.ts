import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsOptional } from 'class-validator';
import { SessionAttendanceDto } from './session-attendance.dto';

export class SessionAttendanceWithSessionDto extends SessionAttendanceDto {
  @ApiProperty({ description: 'Session ID', required: false })
  @IsOptional()
  @IsUUID()
  sessionId?: string;
}
