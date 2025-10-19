import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEmail, IsDate, IsBoolean, MinLength, Matches } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class UpdateAdminDto {
  @ApiProperty({
    example: '100002010',
    description: 'The CIN (National Identification Number) of the admin',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MinLength(8)
  cin?: string;

  @ApiProperty({
    example: 'John',
    description: 'The first name of the admin',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  firstname?: string;

  @ApiProperty({
    example: 'Doe',
    description: 'The last name of the admin',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  lastname?: string;

  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'The email address of the admin',
    required: false,
  })
  @IsEmail()
  @IsOptional()
  @Transform(({ value }) => value?.toLowerCase().trim())
  email?: string;

  @ApiProperty({
    example: 'NewPassword123!',
    description: 'The new password for the admin account',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MinLength(4)
  password?: string;

  @ApiProperty({
    description: 'The birthday of the admin',
    required: false,
  })
  @IsDate()
  @Type(() => Date)
  @IsOptional()
  birthday?: Date;

  @ApiProperty({
    description: 'The gender of the admin',
    enum: ['MALE', 'FEMALE', 'male', 'female', 'Male', 'Female'],
    required: false,
  })
  @IsString()
  @IsOptional()
  @Matches(/^(MALE|FEMALE|male|female|Male|Female)$/, {
    message: 'Gender must be either MALE, FEMALE, male, female, Male, or Female',
  })
  gender?: string;

  @ApiProperty({
    example: 'https://example.com/avatar.jpg',
    description: 'The avatar URL of the admin',
    required: false,
  })
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiProperty({
    example: '123 Main St, City, Country',
    description: 'The address of the admin',
    required: false,
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({
    example: '+1234567890',
    description: 'The phone number of the admin',
    required: false,
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({
    example: 'EN',
    description: 'Two-letter language code for the admin (default XX for unspecified)',
    required: false,
    default: 'XX',
  })
  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{2}$/)
  language?: string;

  @ApiProperty({
    description: 'Specifies if the admin is active',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    description: 'Specifies if the admin is in onboarding phase',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  userOnboarding?: boolean;

  @ApiProperty({
    description: 'The user who last updated the record',
    required: false,
  })
  @IsString()
  @IsOptional()
  updatedBy?: string;

  @ApiProperty({
    description: 'The establishment that the admin is associated with (optional, will be set automatically)',
    required: false,
  })
  @IsString()
  @IsOptional()
  establishmentId?: string;
}
