import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsDate,
  IsUUID,
  IsEnum,
  MinLength,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BaseUserDto } from '@/gloabal/BaseUserDto';
import { Role } from '@/auth/enums/role.enum';
import { OmitType } from '@nestjs/swagger';

// Create a modified base DTO that omits 'cin' from BaseUserDto
class BaseB2CClientDto extends OmitType(BaseUserDto, ['cin'] as const) {}

export class CreateB2CClientDto extends BaseB2CClientDto {
  // Add cin as optional for B2C clients
  @ApiProperty({
    example: '100002010',
    description:
      'The CIN (National Identification Number) of the user (optional for B2C clients)',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MinLength(8)
  cin?: string;

  @ApiProperty({
    description: 'The role of the user',
    enum: Role,
    enumName: 'Role',
    default: Role.B2C_CLIENT,
  })
  @IsEnum(Role)
  @IsOptional()
  role: Role = Role.B2C_CLIENT;

  @ApiProperty({ example: '2024-01-01', required: false })
  @IsDate()
  @Type(() => Date)
  @IsOptional()
  enrolledDate?: Date;

  @ApiProperty({ example: 'High School Name', required: false })
  @IsString()
  @IsOptional()
  schoolName?: string;

  // Add etablissementId field with default value
  @ApiProperty({
    example: 'ac32b3ce-106b-4c57-a840-69d530479171',
    required: false,
    default: 'ac32b3ce-106b-4c57-a840-69d530479171',
  })
  @IsUUID()
  @IsOptional()
  etablissementId: string = 'ac32b3ce-106b-4c57-a840-69d530479171';

  @ApiProperty({
    description: 'Cloudflare Turnstile captcha token',
    required: true,
    example: '0x4AAAAAABd-mE5vPUgrVDgc_token_value',
  })
  @IsString()
  @IsNotEmpty()
  captchaToken: string;
}
