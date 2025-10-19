import { BaseUserDto } from '@/gloabal/BaseUserDto';
import { IsArray, IsUUID, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateParentDto extends BaseUserDto {
  @IsArray()
  @IsUUID('all', { each: true })
  @IsOptional()
  studentIds?: string[];

  @ApiProperty({
    example: 'ef6cbd92-1827-4342-890a-6b18d8ce9af9',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  etablissementId?: string;
}
