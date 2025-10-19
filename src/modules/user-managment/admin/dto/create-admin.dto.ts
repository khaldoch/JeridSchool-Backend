import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';
import { BaseUserDto } from 'src/gloabal/BaseUserDto';
export class CreateAdminDto extends BaseUserDto {
  @ApiProperty({
    description:
      'The etablissement that the admin is associated with (optional, will be set automatically for admins)',
    required: false,
  })
  @IsString()
  @IsOptional()
  etablissementId?: string;
}
