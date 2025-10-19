import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLoggerService } from './activity-logger.service';
import { ActivityLog } from './entities/activity-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ActivityLog])],
  providers: [ActivityLoggerService],
  exports: [ActivityLoggerService],
})
export class ActivityLoggerModule {}
