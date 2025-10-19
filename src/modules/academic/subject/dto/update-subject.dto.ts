import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsArray, IsUUID, IsOptional } from 'class-validator';

export class UpdateSubjectDto {
  @ApiProperty({
    example: 'Advanced Mathematics',
    description: 'The updated name of the subject',
    required: false,
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({
    type: [String],
    example: ['teacher-id-1', 'teacher-id-2'],
    description: 'A list of teacher IDs associated with the subject',
    required: false,
  })
  @IsArray()
  @IsUUID('4', { each: true }) // Validate each item in the array as a UUID v4
  @IsOptional()
  teacherIds?: string[];

  @ApiProperty({
    description: 'The ID of the establishment this subject belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID('4')
  @IsOptional()
  etablissementId?: string;

  @ApiProperty({
    description: 'ID of the user who created the subject',
    example: 'creator-uuid',
    required: false,
  })
  @IsString()
  @IsOptional()
  createdBy?: string;

  @ApiProperty({
    description: 'ID of the user who last updated the subject',
    example: 'updater-uuid',
    required: false,
  })
  @IsString()
  @IsOptional()
  updatedBy?: string;
}
