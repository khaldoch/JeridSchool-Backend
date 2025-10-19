import {
  Module,
  MiddlewareConsumer,
  RequestMethod,
  forwardRef,
  NestModule,
} from '@nestjs/common';
import { StudentService } from './student.service';
import { StudentController } from './student.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Class } from 'src/modules/academic/class/entities/class.entity';
import { ResendModule } from '@/mailgun/resend.module';
import { UserInfoMiddleware } from '@/auth/middleware/user-info.middleware';
import { SuperAdminEtablissementMiddleware } from '@/auth/middleware/superadmin-etablissement.middleware';
import { EtablissementEntityModule } from '@/modules/etablissement/etablissement-entity.module';
import { DashboardServiceModule } from '@/modules/dashboard/dashboard-service.module';
import { UserEntity } from '../../../gloabal/UserEntity';
import { StudentProfile } from './entities/student-profile.entity';
import { ParentProfile } from '../parent/entities/parent-profile.entity';
import { Parent } from '../parent/entities/parent.entity';
import { Student } from './entities/student.entity';
import { UserModule } from '../../../gloabal/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      StudentProfile,
      ParentProfile,
      Parent,
      Student,
      Class,
    ]),
    EtablissementEntityModule,
    ResendModule,
    forwardRef(() => DashboardServiceModule),
    forwardRef(() => UserModule),
  ],
  controllers: [StudentController],
  providers: [StudentService],
  exports: [StudentService, TypeOrmModule],
})
export class StudentModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply UserInfoMiddleware to all routes
    consumer.apply(UserInfoMiddleware).forRoutes(StudentController);

    // Apply SuperAdminEtablissementMiddleware to POST and PATCH routes
    consumer
      .apply(SuperAdminEtablissementMiddleware)
      .forRoutes(
        { path: 'student', method: RequestMethod.POST },
        { path: 'student/:id', method: RequestMethod.PATCH },
      );
  }
}
