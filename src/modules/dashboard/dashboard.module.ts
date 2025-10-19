import {
  Module,
  MiddlewareConsumer,
  NestModule,
  forwardRef,
} from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardServiceModule } from './dashboard-service.module';
import { DashboardController } from './dashboard.controller';
import { DashboardGateway } from './dashboard.gateway';
import { dashboardProviders } from './dashboard.providers';
import { DashboardCoreModule } from './dashboard-core.module';
import { UserInfoMiddleware } from '../../auth/middleware/user-info.middleware';
import { DashboardEtablissementMiddleware } from '../../auth/middleware/dashboard-etablissement.middleware';
import { UserEntity } from '../../gloabal/UserEntity';
import { Etablissement } from '../../modules/etablissement/entities/etablissement.entity';
import { SuperAdminProfile } from '../../modules/user-managment/super-admin/entities/super-admin-profile.entity';
import { ActivityLoggerModule } from './activity-logger.module';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your-secret-key',
      signOptions: { expiresIn: '1d' },
    }),
    TypeOrmModule.forFeature([UserEntity, Etablissement, SuperAdminProfile]),
    forwardRef(() => DashboardServiceModule),
    DashboardCoreModule,
    ActivityLoggerModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardGateway, ...dashboardProviders],
  exports: [DashboardGateway],
})
export class DashboardModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // First apply UserInfoMiddleware to get the user from JWT
    consumer.apply(UserInfoMiddleware).forRoutes(DashboardController);

    // Then apply DashboardEtablissementMiddleware to ensure etablissementId is set
    consumer
      .apply(DashboardEtablissementMiddleware)
      .forRoutes(DashboardController);
  }
}
