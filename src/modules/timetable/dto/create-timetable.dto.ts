import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsBoolean } from 'class-validator';

export class CreateTimetableDto {
  @ApiProperty({ description: 'Timetable data in JSON format' })
  @IsNotEmpty()
  data: any;

  @ApiProperty({
    description: 'Input data for timetable generation in JSON format',
    required: false,
  })
  @IsOptional()
  inputData?: any;

  @ApiProperty({ description: 'Description of the timetable', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Academic year of the timetable',
    required: false,
  })
  @IsOptional()
  @IsString()
  academicYear?: string;

  @ApiProperty({
    description: 'Whether the timetable is active',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
