import {
  Module,
  NestModule,
  MiddlewareConsumer,
  RequestMethod,
  forwardRef,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { StudentModule } from 'src/modules/user-managment/student/student.module';
import { TeacherModule } from 'src/modules/user-managment/teacher/teacher.module';
import { UserInfoMiddleware } from 'src/auth/middleware/user-info.middleware';
import { SuperAdminEtablissementMiddleware } from 'src/auth/middleware/superadmin-etablissement.middleware';
import { ResendModule } from '@/mailgun/resend.module';
import { EtablissementEntityModule } from '../../etablissement/etablissement-entity.module';
import { UserEntity } from '../../../gloabal/UserEntity';
import { AdminProfile } from './entities/admin-profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, AdminProfile]),
    EtablissementEntityModule,
    forwardRef(() => StudentModule),
    forwardRef(() => TeacherModule),
    ResendModule,
    forwardRef(() =>
      import('../../../gloabal/user.module').then((m) => m.UserModule),
    ),
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(UserInfoMiddleware).forRoutes(AdminController);

    consumer
      .apply(SuperAdminEtablissementMiddleware)
      .forRoutes({ path: 'admin', method: RequestMethod.POST });
  }
}
