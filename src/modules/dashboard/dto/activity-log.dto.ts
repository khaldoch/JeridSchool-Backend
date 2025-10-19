import { ApiProperty } from '@nestjs/swagger';
import { ActivityType, ActionType } from '../entities/activity-log.entity';
import { IsOptional, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class ActivityLogDto {
  @ApiProperty({ description: 'Unique identifier for the activity' })
  id: string;

  @ApiProperty({
    description: 'Type of entity that was affected',
    enum: ActivityType,
  })
  type: ActivityType;

  @ApiProperty({
    description: 'Action that was performed',
    enum: ActionType,
  })
  action: ActionType;

  @ApiProperty({ description: 'ID of the entity that was affected' })
  entityId: string;

  @ApiProperty({ description: 'Name of the entity that was affected' })
  entityName: string;

  @ApiProperty({ description: 'Timestamp when the activity occurred' })
  timestamp: Date;

  @ApiProperty({ description: 'Details about the activity' })
  details: string;

  @ApiProperty({ description: 'User who performed the action' })
  performedBy: {
    id: string;
    name: string;
    role?: string;
  };
}

export class ActivityLogQueryDto {
  @ApiProperty({
    description: 'Number of activities to return',
    required: false,
    default: 10,
    type: Number,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number) // Transform string to number
  @IsInt({ message: 'Limit must be an integer' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(100, { message: 'Limit cannot exceed 100' })
  limit?: number;
}
