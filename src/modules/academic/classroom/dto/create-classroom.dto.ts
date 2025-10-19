import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsInt,
  Min,
  IsArray,
  IsBoolean,
  IsUUID,
} from 'class-validator';

export class CreateClassroomDto {
  @ApiProperty({
    description: 'Name of the classroom',
    example: 'Room 101',
  })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Type of classroom (e.g., Regular, Lab, Computer Room)',
    example: 'Regular',
  })
  @IsNotEmpty()
  @IsString()
  type: string;

  @ApiProperty({
    description: 'Capacity of the classroom (number of students)',
    example: 30,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  capacity?: number;

  @ApiProperty({
    description: 'Floor number where the classroom is located',
    example: '1st Floor',
    required: false,
  })
  @IsOptional()
  @IsString()
  floor?: string;

  @ApiProperty({
    description: 'Building name or number where the classroom is located',
    example: 'Building A',
    required: false,
  })
  @IsOptional()
  @IsString()
  building?: string;

  @ApiProperty({
    description: 'Additional features of the classroom',
    example: ['Projector', 'Whiteboard', 'Air Conditioning'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @ApiProperty({
    description: 'Notes about the classroom',
    example: 'Recently renovated with new desks',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    description: 'Whether the classroom is active',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    description:
      'ID of the establishment this classroom belongs to (optional for admins, required for super admins)',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  etablissementId?: string;

  // These will be set by the controller
  createdBy?: string;
  updatedBy?: string;
}
