import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional } from 'class-validator';

export class CreateClassDto {
  @ApiProperty({ description: 'Name of the class', example: 'Class A' })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'UUID of the grade this class belongs to',
    example: '3f4b7e67-9d23-4c2b-a4b1-0f9e1c5b8d3c',
  })
  @IsUUID()
  gradeId: string;

  @ApiProperty({
    description: 'UUID of the supervisor for the class',
    example: '1d2c3a4b-5e6f-7g8h-9i0j-1k2l3m4n5o6p',
  })
  @IsUUID()
  supervisorId: string;

  @ApiProperty({
    description: 'UUID of the establishment this class belongs to',
    example: '5a6b7c8d-9e0f-1a2b-3c4d-5e6f7g8h9i0j',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  etablissementId?: string;

  @ApiProperty({
    description: 'ID of the user who created the class',
    example: 'creator-uuid',
    required: false,
  })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiProperty({
    description: 'ID of the user who updated the class',
    example: 'updater-uuid',
    required: false,
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}
