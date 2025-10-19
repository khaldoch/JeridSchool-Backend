import { ApiProperty } from '@nestjs/swagger';

export enum LessonStatus {
  HAPPENING_NOW = 'happening_now',
  UPCOMING = 'upcoming',
  FREE_PERIOD = 'free_period',
}

export class UpcomingLessonResponseDto {
  @ApiProperty({
    description: 'Current status of the lesson',
    enum: LessonStatus,
    enumName: 'LessonStatus',
  })
  status: LessonStatus;

  @ApiProperty({
    description: 'Subject name',
    example: 'Mathematics',
    nullable: true,
  })
  subject?: string;

  @ApiProperty({
    description: 'Teacher name',
    example: 'Ahmed Ahmed',
    nullable: true,
  })
  teacher?: string;

  @ApiProperty({
    description: 'Teacher ID',
    example: '85c2b2ae-0581-49fa-9a59-f2a784bfabaa',
    nullable: true,
  })
  teacherId?: string;

  @ApiProperty({
    description: 'Class name',
    example: 'Grade 3 B',
    nullable: true,
  })
  className?: string;

  @ApiProperty({
    description: 'Room/Hall name',
    example: 'LAB210',
    nullable: true,
  })
  room?: string;

  @ApiProperty({
    description: 'Day of the week',
    example: 'Monday',
    nullable: true,
  })
  day?: string;

  @ApiProperty({
    description: 'Time slot in 12-hour format',
    example: '10:00 AM => 11:00 AM',
    nullable: true,
  })
  timeSlot?: string;

  @ApiProperty({
    description: 'Current time in Tunisia timezone',
    example: '09:45 AM',
  })
  currentTime: string;

  @ApiProperty({
    description: 'Current day in Tunisia timezone',
    example: 'Monday',
  })
  currentDay: string;

  @ApiProperty({
    description: 'Minutes until lesson starts (if upcoming) or minutes until lesson ends (if happening now)',
    example: 15,
    nullable: true,
  })
  minutesUntil?: number;

  @ApiProperty({
    description: 'Status message explaining the current situation',
    example: 'Your next lesson starts in 15 minutes',
  })
  message: string;

  @ApiProperty({
    description: 'Date for which this lesson information applies',
    example: '2025-01-06',
  })
  date: string;
}