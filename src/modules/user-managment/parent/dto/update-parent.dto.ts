import { IsOptional, IsUUID, IsArray, IsString, Matches } from 'class-validator';
import { BaseUserDto } from '@/gloabal/BaseUserDto';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateParentDto extends BaseUserDto {
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  studentIds?: string[];

  @ApiProperty({
    description:
      'The establishment that the parent is associated with (optional, will be set automatically)',
    required: false,
  })
  @IsString()
  @IsUUID()
  @IsOptional()
  establishmentId?: string;

  @ApiProperty({
    example: 'EN',
    description: 'Two-letter language code for the parent (default XX for unspecified)',
    required: false,
    default: 'XX',
  })
  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{2}$/)
  language?: string;
}
