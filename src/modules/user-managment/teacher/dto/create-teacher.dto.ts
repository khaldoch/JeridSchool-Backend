import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsArray,
  IsUUID,
  IsNotEmpty,
  IsOptional,
  ValidateIf,
} from 'class-validator';
import { BaseUserDto } from 'src/gloabal/BaseUserDto';

/**
 * @class CreateTeacherDto
 * @description Data Transfer Object for creating a new teacher in the system
 *
 * This DTO extends BaseUserDto which includes common user properties like:
 * - firstname
 * - lastname
 * - email
 * - password
 *
 * @extends {BaseUserDto}
 */
export class CreateTeacherDto extends BaseUserDto {
  /**
   * The professional title of the teacher
   * @example "Professor"
   * @example "Dr."
   * @example "Assistant Professor"
   */
  @ApiProperty({
    example: 'Professor',
    description: 'The title or role of the teacher in the school',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  /**
   * Array of subject UUIDs that the teacher is qualified to teach
   * Each UUID must be a valid v4 UUID
   * This field is optional and can be empty or omitted
   *
   * @example ["5938897a-da7b-48be-83fe-eb048830b09a"]
   */
  @ApiProperty({
    type: [String],
    example: ['5938897a-da7b-48be-83fe-eb048830b09a'],
    description: 'A list of subject IDs associated with the teacher (optional)',
    required: false,
  })
  @IsArray()
  @ValidateIf((o) => o.subjectIds && o.subjectIds.length > 0)
  @IsUUID('4', { each: true })
  @IsOptional()
  subjectIds: string[];

  /**
   * UUID of the establishment where the teacher works
   * Must be a valid v4 UUID of an existing establishment
   * This field is optional as it will be set automatically from the user context
   *
   * @example "5938897a-da7b-48be-83fe-eb048830b09a"
   */
  @ApiProperty({
    example: '5938897a-da7b-48be-83fe-eb048830b09a',
    description:
      'The establishment ID that the teacher is enrolled in (optional, will be set from user context)',
    required: false,
  })
  @ValidateIf((o) => !!o.establishmentId)
  @IsUUID('4')
  @IsOptional()
  establishmentId: string;
}
