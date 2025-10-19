import {
  Module,
  MiddlewareConsumer,
  RequestMethod,
  forwardRef,
} from '@nestjs/common';
import { B2CClientService } from './b2c-client.service';
import { B2CClientController } from './b2c-client.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ResendModule } from '@/mailgun/resend.module';
import { UserInfoMiddleware } from '@/auth/middleware/user-info.middleware';
import { SuperAdminEtablissementMiddleware } from '@/auth/middleware/superadmin-etablissement.middleware';
import { EtablissementEntityModule } from '@/modules/etablissement/etablissement-entity.module';
import { DashboardServiceModule } from '@/modules/dashboard/dashboard-service.module';
import { UserEntity } from '../../../gloabal/UserEntity';
import { B2CClientProfile } from './entities/b2c-client-profile.entity';
import { B2CClient } from './entities/b2c-client.entity';
import { UserModule } from '../../../gloabal/user.module';
import { CaptchaModule } from '@/common/services/captcha.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, B2CClientProfile, B2CClient]),
    EtablissementEntityModule,
    ResendModule,
    CaptchaModule,
    forwardRef(() => DashboardServiceModule),
    forwardRef(() => UserModule),
  ],
  controllers: [B2CClientController],
  providers: [B2CClientService],
  exports: [TypeOrmModule, B2CClientService],
})
export class B2CClientModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply UserInfoMiddleware to all routes except the register endpoint
    consumer
      .apply(UserInfoMiddleware)
      .exclude({ path: 'b2c-client/register', method: RequestMethod.POST })
      .forRoutes(B2CClientController);

    // Apply SuperAdminEtablissementMiddleware to POST and PATCH routes (except register)
    consumer
      .apply(SuperAdminEtablissementMiddleware)
      .exclude({ path: 'b2c-client/register', method: RequestMethod.POST })
      .forRoutes(
        { path: 'b2c-client', method: RequestMethod.POST },
        { path: 'b2c-client/:id', method: RequestMethod.PATCH },
      );
  }
}
