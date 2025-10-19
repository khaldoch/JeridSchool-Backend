import { ApiProperty } from '@nestjs/swagger';
import {
  IsUUID,
  IsString,
  IsEnum,
  IsBoolean,
  IsOptional,
} from 'class-validator';
import { NotificationType } from '../entities/notification.entity';

export class CreateNotificationDto {
  @ApiProperty({ description: 'User ID who should receive the notification' })
  @IsUUID()
  userId: string;

  @ApiProperty({ description: 'Title of the notification' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Content of the notification' })
  @IsString()
  content: string;

  @ApiProperty({
    enum: NotificationType,
    enumName: 'NotificationType',
    required: false,
  })
  @IsOptional()
  @IsEnum(NotificationType)
  type?: NotificationType;

  @ApiProperty({
    description: 'Whether the notification has been read',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isRead?: boolean;

  @ApiProperty({
    description: 'Related entity ID (e.g., attendance ID, announcement ID)',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  relatedEntityId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  createdBy?: string;
}
