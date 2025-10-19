import { ApiProperty, PartialType } from '@nestjs/swagger';
import { CreateSuperAdminDto } from './create-super-admin.dto';
import { IsOptional, IsString, Matches } from 'class-validator';

export class UpdateSuperAdminDto extends PartialType(CreateSuperAdminDto) {
  @ApiProperty({
    example: 'EN',
    description: 'Two-letter language code for the super admin (default XX for unspecified)',
    required: false,
    default: 'XX',
  })
  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{2}$/)
  language?: string;
}
