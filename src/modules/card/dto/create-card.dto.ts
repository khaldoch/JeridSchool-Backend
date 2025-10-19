import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsNumber,
  Min,
  Max,
  IsString,
  IsEnum,
  IsBoolean,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ThemeDto {
  @ApiProperty({
    description: 'Theme ID',
    example: 'red-classic',
  })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({
    description: 'Theme name',
    example: 'Red Classic',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Primary color (hex code)',
    example: '#c41e3a',
  })
  @IsString()
  @IsNotEmpty()
  primaryColor: string;

  @ApiProperty({
    description: 'Secondary color (hex code)',
    example: '#f5f5f5',
  })
  @IsString()
  @IsNotEmpty()
  secondaryColor: string;

  @ApiProperty({
    description: 'Accent color (hex code)',
    example: '#ffcc00',
  })
  @IsString()
  @IsNotEmpty()
  accentColor: string;

  @ApiProperty({
    description: 'Text color (hex code)',
    example: '#ffffff',
  })
  @IsString()
  @IsNotEmpty()
  textColor: string;
}

export class CustomFieldsDto {
  @ApiProperty({
    description: 'Card layout orientation',
    enum: ['horizontal', 'vertical'],
    example: 'horizontal',
  })
  @IsEnum(['horizontal', 'vertical'])
  @IsOptional()
  cardLayout?: 'horizontal' | 'vertical';

  @ApiProperty({
    description: 'Whether to show QR code on the card',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  showQRCode?: boolean;

  @ApiProperty({
    description: 'Additional custom fields',
    example: { backgroundColor: '#f5f5f5' },
    additionalProperties: true,
  })
  @IsOptional()
  additionalFields?: Record<string, any>;

  // Allow any additional properties
  [key: string]: any;
}

export class CardPreferencesDto {
  @ApiProperty({
    description: 'Theme settings for the card',
    type: ThemeDto,
  })
  @ValidateNested()
  @Type(() => ThemeDto)
  @IsOptional()
  theme?: ThemeDto;

  @ApiProperty({
    description: 'Font style for the card',
    required: false,
    example: 'modern',
  })
  @IsString()
  @IsOptional()
  fontStyle?: string;

  @ApiProperty({
    description: 'Additional information to display on the card',
    required: false,
    example: 'Valid until DEC 2024',
  })
  @IsString()
  @IsOptional()
  additionalInfo?: string;

  @ApiProperty({
    description: 'Custom fields for the card',
    required: false,
    type: CustomFieldsDto,
  })
  @ValidateNested()
  @Type(() => CustomFieldsDto)
  @IsOptional()
  customFields?: CustomFieldsDto;
}

export class CreateCardDto {
  @ApiProperty({
    description: 'Theme number for the card',
    example: 1,
    minimum: 1,
    maximum: 10,
  })
  @IsNumber()
  @Min(1)
  @Max(10)
  @IsOptional()
  themeNumber?: number = 1;

  @ApiProperty({
    description: 'Color number for the card',
    example: 1,
    minimum: 1,
    maximum: 10,
  })
  @IsNumber()
  @Min(1)
  @Max(10)
  @IsOptional()
  colorNumber?: number = 1;

  @ApiProperty({
    description: 'Card preferences and theme settings',
    required: false,
    type: CardPreferencesDto,
  })
  @ValidateNested()
  @Type(() => CardPreferencesDto)
  @IsOptional()
  preferences?: CardPreferencesDto;

  @ApiProperty({
    description: 'ID of the establishment this card belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional() // Optional because it will be set automatically for admin users
  etablissementId?: string;
}
