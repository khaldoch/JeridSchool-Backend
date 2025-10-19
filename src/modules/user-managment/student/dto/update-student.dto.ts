import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateStudentDto } from './create-student.dto';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsDate,
  MinLength,
  Matches,
  IsBoolean,
  IsEnum,
  IsUUID,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { Role } from '@/auth/enums/role.enum';

export class UpdateStudentDto {
  @IsString()
  @IsOptional()
  @MinLength(8)
  cin?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  firstname?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  lastname?: string;

  @IsEmail()
  @IsOptional()
  @Transform(({ value }) => value?.toLowerCase().trim())
  email?: string;

  @IsString()
  @IsOptional()
  @MinLength(4)
  password?: string;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  birthday?: Date;

  @IsString()
  @IsOptional()
  @Matches(/^(MALE|FEMALE|male|female|Male|Female)$/, {
    message:
      'Gender must be either MALE, FEMALE, male, female, Male, or Female',
  })
  gender?: string;

  @IsString()
  @IsOptional()
  avatar?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{2}$/)
  language?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsBoolean()
  @IsOptional()
  userOnboarding?: boolean;

  @IsEnum(Role)
  @IsOptional()
  role?: Role = Role.STUDENT;

  @IsString()
  @IsOptional()
  gradeLevel?: string;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  enrolledDate?: Date;

  @IsUUID()
  @IsOptional()
  parentId?: string;

  @IsUUID()
  @IsOptional()
  classId?: string;

  @IsString()
  @IsOptional()
  parent?: string;

  @IsString()
  @IsOptional()
  class?: string;

  @IsBoolean()
  @IsOptional()
  isPaid?: boolean;

  @IsUUID()
  @IsOptional()
  etablissementId?: string;

  @IsString()
  @IsOptional()
  updatedBy?: string;
}
