import {
  Module,
  MiddlewareConsumer,
  NestModule,
  forwardRef,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimetableService } from './timetable.service';
import { TimetableController } from './timetable.controller';
import { CurrentSessionController } from './current-session.controller';
import { SessionController } from './session.controller';
import { AdminSessionController } from './admin-session.controller';
import { Timetable } from './entities/timetable.entity';
import { Session } from './entities/session.entity';
import { EtablissementModule } from '../etablissement/etablissement.module';
import { DashboardEtablissementMiddleware } from '@/auth/middleware/dashboard-etablissement.middleware';
import { SessionService } from './session.service';
import { SessionStatusService } from './session-status.service';
import { SessionSchedulerModule } from './session-scheduler.module';
import { Teacher } from '../user-managment/teacher/entities/teacher.entity';
import { TeacherService } from './teacher.service';
import { StudentProfile } from '../user-managment/student/entities/student-profile.entity';
import { Class } from '../academic/class/entities/class.entity';
import { Attendance } from '../attendance/entities/attendance.entity';
import { UserEntity } from '../../gloabal/UserEntity';
import { TeacherProfile } from '../user-managment/teacher/entities/teacher-profile.entity';
import { ParentProfile } from '../user-managment/parent/entities/parent-profile.entity';
import { DashboardModule } from '../dashboard/dashboard.module';
import { StudentModule } from '../user-managment/student/student.module';
import { Etablissement } from '../etablissement/entities/etablissement.entity';
import { SuperAdminProfile } from '../user-managment/super-admin/entities/super-admin-profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Timetable,
      Session,
      Teacher,
      StudentProfile,
      ParentProfile,
      Class,
      Attendance,
      UserEntity,
      TeacherProfile,
      Etablissement,
      SuperAdminProfile,
    ]),
    forwardRef(() => EtablissementModule),
    forwardRef(() => DashboardModule),
    forwardRef(() => StudentModule),
    SessionSchedulerModule,
  ],
  controllers: [
    TimetableController,
    CurrentSessionController,
    SessionController,
    AdminSessionController,
  ],
  providers: [
    TimetableService,
    SessionService,
    SessionStatusService,
    TeacherService,
  ],
  exports: [
    TimetableService,
    SessionService,
    SessionStatusService,
    TeacherService,
  ],
})
export class TimetableModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(DashboardEtablissementMiddleware)
      .forRoutes(
        TimetableController,
        CurrentSessionController,
        SessionController,
        AdminSessionController,
      );
  }
}
