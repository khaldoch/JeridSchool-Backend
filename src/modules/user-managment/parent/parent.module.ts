import {
  Module,
  MiddlewareConsumer,
  RequestMethod,
  forwardRef,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParentService } from './parent.service';
import { ParentController } from './parent.controller';
import { Etablissement } from '@/modules/etablissement/entities/etablissement.entity';
import { UserInfoMiddleware } from '@/auth/middleware/user-info.middleware';
import { SuperAdminEtablissementMiddleware } from '@/auth/middleware/superadmin-etablissement.middleware';
import { Attendance } from '@/modules/attendance/entities/attendance.entity';
import { UserEntity } from '../../../gloabal/UserEntity';
import { ParentProfile } from './entities/parent-profile.entity';
import { StudentProfile } from '../student/entities/student-profile.entity';
import { Student } from '../student/entities/student.entity';
import { UserModule } from '../../../gloabal/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      ParentProfile,
      StudentProfile,
      Student,
      Etablissement,
      Attendance,
    ]),
    forwardRef(() => UserModule),
  ],
  controllers: [ParentController],
  providers: [ParentService],
  exports: [ParentService],
})
export class ParentModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply UserInfoMiddleware to all routes
    consumer.apply(UserInfoMiddleware).forRoutes(ParentController);

    // Apply SuperAdminEtablissementMiddleware to POST and PATCH routes
    consumer
      .apply(SuperAdminEtablissementMiddleware)
      .forRoutes(
        { path: 'parent', method: RequestMethod.POST },
        { path: 'parent/:id', method: RequestMethod.PATCH },
      );
  }
}
