import { IsBoolean, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateServiceConfigDto {
  @ApiProperty({ description: 'Whether the service is enabled for the user' })
  @IsBoolean()
  isEnabled: boolean;

  @ApiPropertyOptional({ description: 'Service feature configurations' })
  @IsOptional()
  @IsObject()
  features?: Record<string, boolean>;
}

export class BulkUpdateServiceConfigDto {
  @ApiProperty({ 
    description: 'Service configurations by service ID',
    type: 'object',
    additionalProperties: {
      type: 'object',
      properties: {
        isEnabled: { type: 'boolean' },
        features: { type: 'object', additionalProperties: { type: 'boolean' } }
      }
    }
  })
  @IsObject()
  services: Record<string, UpdateServiceConfigDto>;
}

export class DependencyCheckDto {
  @ApiProperty({ description: 'User ID to check dependencies for' })
  @IsUUID()
  userId: string;

  @ApiProperty({ description: 'Service ID to check' })
  @IsString()
  serviceId: string;

  @ApiProperty({ description: 'Action to perform', enum: ['enable', 'disable'] })
  @IsString()
  action: 'enable' | 'disable';
}

export class ServiceConfigResponseDto {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Service configurations by service ID' })
  services: Record<string, {
    isEnabled: boolean;
    features?: Record<string, boolean>;
  }>;
}

export class DependencyCheckResultDto {
  @ApiProperty({ description: 'Whether the action can be performed' })
  canPerform: boolean;

  @ApiProperty({ description: 'Services that would be affected' })
  affectedServices: string[];

  @ApiProperty({ description: 'Warning messages' })
  warnings: string[];

  @ApiProperty({ description: 'Error messages' })
  errors: string[];
}