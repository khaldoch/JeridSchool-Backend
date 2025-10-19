import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsNotEmpty,
  IsBoolean,
  IsDate,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateSuperAdminDto {
  @ApiProperty({ description: 'The cin of the admin' })
  @IsString()
  cin: string;

  @ApiProperty({ description: 'The first name of the admin' })
  @IsString()
  @IsNotEmpty()
  firstname: string;

  @ApiProperty({ description: 'The last name of the admin' })
  @IsString()
  @IsNotEmpty()
  lastname: string;

  @ApiProperty({
    description: 'The email address of the admin',
    uniqueItems: true,
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: 'The password for the admin account' })
  @IsString()
  @IsNotEmpty()
  password: string;

  @ApiProperty({
    description: 'Specifies if the admin is active',
    default: false,
  })
  @IsBoolean()
  isActive: boolean;

  @ApiProperty({ description: 'The birthday of the admin', required: false })
  @IsDate()
  @Type(() => Date)
  birthday?: Date;

  @ApiProperty({ description: 'The gender of the admin' })
  @IsString()
  @IsNotEmpty()
  gender: string;

  @ApiProperty({ description: 'The avatar URL of the admin', required: false })
  @IsString()
  avatar?: string;
}
