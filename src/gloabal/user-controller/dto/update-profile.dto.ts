import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsDate,
  MinLength,
  Matches,
  IsBoolean,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class UpdateProfileDto {
  @ApiProperty({
    example: 'John',
    description: 'The first name of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value.trim())
  firstname?: string;

  @ApiProperty({
    example: 'Doe',
    description: 'The last name of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value.trim())
  lastname?: string;

  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'The email address of the user',
    required: false,
  })
  @IsEmail()
  @IsOptional()
  @Transform(({ value }) => value.toLowerCase().trim())
  email?: string;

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
    required: false,
  })
  @IsString()
  @IsOptional()
  @Matches(/^(MALE|FEMALE|male|female|Male|Female)$/, {
    message:
      'Gender must be either MALE, FEMALE, male, female, Male, or Female',
  })
  gender?: string;

  @ApiProperty({
    description: 'The avatar URL of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiProperty({
    description: 'The CIN (National Identification Number) of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MinLength(8)
  cin?: string;

  @ApiProperty({
    description: 'Specifies if the user is active',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    description: 'Specifies if the user is in onboarding phase',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  userOnboarding?: boolean;

  @ApiProperty({
    description: 'The address of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({
    description: 'The phone number of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  phone?: string;
}

export class UpdateMeDto {
  @ApiProperty({
    example: 'John',
    description: 'The first name of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value.trim())
  firstname?: string;

  @ApiProperty({
    example: 'Doe',
    description: 'The last name of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value.trim())
  lastname?: string;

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
    required: false,
  })
  @IsString()
  @IsOptional()
  @Matches(/^(MALE|FEMALE|male|female|Male|Female)$/, {
    message:
      'Gender must be either MALE, FEMALE, male, female, Male, or Female',
  })
  gender?: string;

  @ApiProperty({
    description: 'The avatar URL of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiProperty({
    description: 'The CIN (National Identification Number) of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MinLength(8)
  cin?: string;

  @ApiProperty({
    description: 'Specifies if the user is active',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    description: 'Specifies if the user is in onboarding phase',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  userOnboarding?: boolean;

  @ApiProperty({
    description: 'The address of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({
    description: 'The phone number of the user',
    required: false,
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({
    description: 'The new password for the user',
    required: false,
    minLength: 6,
  })
  @IsString()
  @IsOptional()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password?: string;
}

export class UpdateLanguageDto {
  @ApiProperty({
    example: 'EN',
    description: 'Two-letter language code for the user (default XX for unspecified)',
  })
  @IsString()
  @Matches(/^[A-Z]{2}$/)
  language: string;
}
