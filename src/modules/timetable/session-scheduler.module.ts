import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { ScheduleModule } from '@nestjs/schedule';
import { Session } from './entities/session.entity';
import { Attendance } from '../attendance/entities/attendance.entity';
import { SessionStatusService } from './session-status.service';
import { SessionSchedulerService } from './session-scheduler.service';
import { SessionSchedulerConfig } from './session-scheduler.config';
import { DashboardModule } from '../dashboard/dashboard.module';

/**
 * Module for the session scheduler
 * Provides services for automatically updating session statuses
 */
@Module({
  imports: [
    // Import TypeORM entities
    TypeOrmModule.forFeature([Session, Attendance]),

    // Import ConfigModule for configuration
    ConfigModule,

    // Import ScheduleModule for cron jobs
    ScheduleModule.forRoot(),

    // Import CacheModule for caching
    CacheModule.register({
      ttl: 600, // 10 minutes in seconds
      max: 1000, // Maximum number of items in cache
      isGlobal: false,
    }),

    // Import DashboardModule for WebSocket gateway
    forwardRef(() => DashboardModule),
  ],
  providers: [
    SessionStatusService,
    SessionSchedulerService,
    SessionSchedulerConfig,
  ],
  exports: [SessionSchedulerService, SessionStatusService],
})
export class SessionSchedulerModule {}
