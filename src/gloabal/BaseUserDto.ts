import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsDate,
  IsNotEmpty,
  MinLength,
  Matches,
  IsBoolean,
  IsEnum,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { Role } from '../auth/enums/role.enum';

export class BaseUserDto {
  @ApiProperty({
    example: '100002010',
    description: 'The CIN (National Identification Number) of the user',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  cin: string;

  @ApiProperty({
    example: 'John',
    description: 'The first name of the user',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  firstname: string;

  @ApiProperty({
    example: 'Doe',
    description: 'The last name of the user',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  lastname: string;

  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'The email address of the user',
  })
  @IsEmail()
  @IsNotEmpty()
  @Transform(({ value }) => value.toLowerCase().trim())
  email: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'The password for the user account',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  password: string;

  @ApiProperty({
    description: 'The birthday of the user',
    required: false,
  })
  @IsDate()
  @Type(() => Date)
  @IsOptional()
  birthday?: Date;

  @ApiProperty({
    description: 'The gender of the user',
    enum: ['MALE', 'FEMALE', 'male', 'female', 'Male', 'Female'],
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^(MALE|FEMALE|male|female|Male|Female)$/, {
    message:
      'Gender must be either MALE, FEMALE, male, female, Male, or Female',
  })
  gender: string;

  @ApiProperty({
    example: 'https://example.com/avatar.jpg',
    description: 'The avatar URL of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiProperty({
    example: '123 Main St, City, Country',
    description: 'The address of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({
    example: '+1234567890',
    description: 'The phone number of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({
    example: 'EN',
    description: 'Two-letter language code for the user (default XX for unspecified)',
    required: false,
    default: 'XX',
  })
  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{2}$/)
  language?: string;

  @ApiProperty({
    example: 'system',
    description: 'The user who created the record',
    required: false,
  })
  @IsString()
  @IsOptional()
  createdBy?: string;

  @ApiProperty({
    example: 'system',
    description: 'The user who last updated the record',
    required: false,
  })
  @IsString()
  @IsOptional()
  updatedBy?: string;
  @ApiProperty({
    description: 'Specifies if the user is active',
    default: false,
  })
  @IsBoolean()
  isActive: boolean;

  @ApiProperty({
    description: 'Specifies if the user is in onboarding phase',
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  userOnboarding?: boolean;

  @ApiProperty({
    description: 'The role of the user',
    enum: Role,
    enumName: 'Role',
    required: false,
  })
  @IsEnum(Role)
  @IsOptional()
  role?: Role;
}
