import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { BaseUserDto } from '@/gloabal/BaseUserDto';
import { Role } from '@/auth/enums/role.enum';

export class RegisterStudentDto extends BaseUserDto {
  @ApiProperty({
    description: 'The role of the user',
    enum: Role,
    enumName: 'Role',
    default: Role.STUDENT,
  })
  @IsOptional()
  role: Role = Role.STUDENT;

  @ApiProperty({
    description: 'CSRF token for protection against CSRF attacks',
    example: 'abc123xyz456',
  })
  @IsString()
  @IsNotEmpty()
  csrfToken: string;

  @ApiProperty({
    description: 'Captcha token from Cloudflare Turnstile',
    example: '0x4AAAAAABd-mFgQUv2RLdMjG_szYKVosxg',
  })
  @IsString()
  @IsNotEmpty()
  captchaToken: string;
}
