import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateCardTemplateDto {
  @ApiProperty({
    description: 'Unique identifier for the template',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  id?: string;
  @ApiProperty({ description: 'Human-readable template name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'URL to a preview image of the template',
    required: false,
  })
  @IsString()
  @IsOptional()
  previewImageUrl?: string;

  @ApiProperty({
    description: 'Template configuration (JSON, HTML/CSS, or reference)',
  })
  @IsNotEmpty()
  config: any;

  @ApiProperty({ description: 'Description of the template', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'ID of the establishment this template belongs to',
  })
  @IsUUID()
  etablissementId: string;
}
