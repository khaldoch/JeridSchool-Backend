import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsUUID,
  ValidateNested,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateAttendanceDto } from './create-attendance.dto';

export class StudentAttendanceRecord {
  @ApiProperty()
  @IsUUID()
  studentId: string;

  @ApiProperty()
  @ValidateNested()
  @Type(() => CreateAttendanceDto)
  attendance: Omit<CreateAttendanceDto, 'studentId'>;
}

export class BulkCreateAttendanceDto {
  @ApiProperty({ description: 'Date of the attendance records' })
  @IsDateString()
  date: string;

  @ApiProperty({ type: [StudentAttendanceRecord] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StudentAttendanceRecord)
  records: StudentAttendanceRecord[];

  @ApiProperty({ required: false })
  @IsUUID()
  createdBy?: string;

  @ApiProperty({ description: 'Etablissement ID', required: false })
  @IsOptional()
  @IsUUID()
  etablissementId?: string;
}
