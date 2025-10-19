import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLog } from './entities/activity-log.entity';
import { DashboardCacheService } from './dashboard.cache.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([ActivityLog])],
  providers: [DashboardCacheService],
  exports: [DashboardCacheService, TypeOrmModule],
})
export class DashboardCoreModule {}
