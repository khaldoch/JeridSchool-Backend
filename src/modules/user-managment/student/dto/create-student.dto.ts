import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsDate,
  IsUUID,
  IsBoolean,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BaseUserDto } from '@/gloabal/BaseUserDto';
import { Role } from '@/auth/enums/role.enum';

export class CreateStudentDto extends BaseUserDto {
  @ApiProperty({
    description: 'The role of the user',
    enum: Role,
    enumName: 'Role',
    default: Role.STUDENT,
  })
  @IsEnum(Role)
  @IsOptional()
  role: Role = Role.STUDENT;
  @ApiProperty({ example: '10th Grade', required: false })
  @IsString()
  @IsOptional()
  gradeLevel?: string;

  @ApiProperty({ example: '2024-01-01', required: false })
  @IsDate()
  @Type(() => Date)
  @IsOptional()
  enrolledDate?: Date;

  @ApiProperty({
    example: '1ed7b5c4-110f-4af3-9532-cc227b1dd868',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  parentId?: string;

  @ApiProperty({
    example: 'cab7c112-a7b7-4def-8a74-05ebb032a7a4',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  classId?: string;

  // Allow direct parent UUID string
  @ApiProperty({
    example: '1ed7b5c4-110f-4af3-9532-cc227b1dd868',
    required: false,
  })
  @IsString()
  @IsOptional()
  parent?: string;

  // Allow direct class UUID string
  @ApiProperty({
    example: 'cab7c112-a7b7-4def-8a74-05ebb032a7a4',
    required: false,
  })
  @IsString()
  @IsOptional()
  class?: string;

  @ApiProperty({ example: false, required: false, default: false })
  @IsBoolean()
  @IsOptional()
  isPaid?: boolean;

  // Add etablissementId field
  @ApiProperty({
    example: 'ef6cbd92-1827-4342-890a-6b18d8ce9af9',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  etablissementId?: string;
}
