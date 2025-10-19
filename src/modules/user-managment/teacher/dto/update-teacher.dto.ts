import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsArray,
  IsUUID,
  IsDate,
  IsNotEmpty,
  MinLength,
  Matches,
  IsBoolean,
  ValidateIf,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

/**
 * @class UpdateTeacherDto
 * @description Data Transfer Object for updating an existing teacher's information
 *
 * This DTO includes all updatable fields for a teacher entity.
 * All fields are optional in the context of updates, allowing partial updates.
 * However, when provided, each field must meet its validation requirements.
 */
export class UpdateTeacherDto {
  /**
   * National Identification Number (CIN) of the teacher
   * Must be at least 8 characters long
   *
   * @example "100002010"
   * @minLength 8
   */
  @ApiProperty({
    example: '100002010',
    description: 'The CIN (National Identification Number) of the teacher',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  cin: string;

  /**
   * Teacher's first name
   * Will be trimmed of whitespace
   *
   * @example "John"
   */
  @ApiProperty({
    example: 'John',
    description: 'The first name of the teacher',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  firstname: string;

  /**
   * Teacher's last name
   * Will be trimmed of whitespace
   *
   * @example "Doe"
   */
  @ApiProperty({
    example: 'Doe',
    description: 'The last name of the teacher',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  lastname: string;

  /**
   * Teacher's email address
   * Will be converted to lowercase and trimmed
   * Must be a valid email format
   *
   * @example "john.doe@example.com"
   */
  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'The email address of the teacher',
  })
  @IsEmail()
  @IsNotEmpty()
  @Transform(({ value }) => value.toLowerCase().trim())
  email: string;

  /**
   * Teacher's password
   * Must be at least 8 characters long
   * Must contain:
   * - At least one uppercase letter
   * - At least one lowercase letter
   * - At least one number or special character
   *
   * @example "Password123!"
   * @minLength 8
   */
  @ApiProperty({
    example: 'Password123!',
    description: 'The password for the teacher account',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MinLength(8, {
    message: 'Password must be at least 8 characters long',
    groups: ['non-empty-password'],
  })
  @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
    message: 'Password is too weak',
    groups: ['non-empty-password'],
  })
  @ValidateIf((o) => o.password !== undefined && o.password.trim() !== '')
  password: string;

  /**
   * Professional title of the teacher
   *
   * @example "Professor"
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
   * At least one subject must be specified
   *
   * @example ["5938897a-da7b-48be-83fe-eb048830b09a"]
   */
  @ApiProperty({
    type: [String],
    example: ['5938897a-da7b-48be-83fe-eb048830b09a'],
    description: 'A list of subject IDs associated with the teacher',
    required: true,
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsNotEmpty()
  subjectIds: string[];

  /**
   * UUID of the establishment where the teacher works
   * Must be a valid v4 UUID of an existing establishment
   *
   * @example "5938897a-da7b-48be-83fe-eb048830b09a"
   */
  @ApiProperty({
    example: '5938897a-da7b-48be-83fe-eb048830b09a',
    description:
      'The establishment ID that teacher is enrolled in (optional, will be set automatically)',
    required: false,
  })
  @IsUUID('4')
  @IsOptional()
  establishmentId?: string;

  /**
   * Teacher's date of birth
   * Must be a valid Date object
   */
  @ApiProperty({
    description: 'The birthday of the teacher',
    required: true,
  })
  @IsDate()
  @Type(() => Date)
  @IsNotEmpty()
  birthday: Date;

  /**
   * Teacher's gender
   * Must be either 'MALE' or 'FEMALE'
   *
   * @example "MALE"
   */
  @ApiProperty({
    description: 'The gender of the teacher',
    enum: ['MALE', 'FEMALE'],
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^(MALE|FEMALE)$/, {
    message: 'Gender must be either MALE or FEMALE',
  })
  gender: string;

  /**
   * Username or ID of the user who created this record
   * Optional field that defaults to 'system'
   *
   * @example "system"
   */
  @ApiProperty({
    example: 'system',
    description: 'The user who created the teacher',
    required: false,
  })
  @IsString()
  @IsOptional()
  createdBy?: string;

  /**
   * Username or ID of the user who last updated this record
   * Optional field that defaults to 'system'
   *
   * @example "system"
   */
  @ApiProperty({
    example: 'system',
    description: 'The user who last updated the teacher',
    required: false,
  })
  @IsString()
  @IsOptional()
  updatedBy?: string;

  /**
   * Avatar URL for the teacher
   * Optional field
   *
   * @example "https://example.com/avatar.jpg"
   */
  @ApiProperty({
    example: 'https://example.com/avatar.jpg',
    description: 'The avatar URL for the teacher',
    required: false,
  })
  @IsString()
  @IsOptional()
  avatar?: string;

  /**
   * Whether the teacher account is active
   * Optional field that defaults to false
   *
   * @example true
   */
  @ApiProperty({
    description: 'Specifies if the teacher is active',
    default: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  /**
   * Teacher's address
   * Optional field
   *
   * @example "123 Main St, City, Country"
   */
  @ApiProperty({
    example: '123 Main St, City, Country',
    description: 'The address of the teacher',
    required: false,
  })
  @IsString()
  @IsOptional()
  address?: string;

  /**
   * Teacher's phone number
   * Optional field
   *
   * @example "+1234567890"
   */
  @ApiProperty({
    example: '+1234567890',
    description: 'The phone number of the teacher',
    required: false,
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({
    example: 'EN',
    description: 'Two-letter language code for the teacher (default XX for unspecified)',
    required: false,
    default: 'XX',
  })
  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{2}$/)
  language?: string;
}
