import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { StudentModule } from './modules/user-managment/student/student.module';
import { ParentModule } from './modules/user-managment/parent/parent.module';
import { GradeModule } from './modules/academic/grade/grade.module';
import { ClassModule } from './modules/academic/class/class.module';
import { AuthModule } from './auth/auth.module';
import { TeacherModule } from './modules/user-managment/teacher/teacher.module';
import { SuperAdminModule } from './modules/user-managment/super-admin/super-admin.module';
import { SubjectModule } from './modules/academic/subject/subject.module';
import { AdminModule } from './modules/user-managment/admin/admin.module';
import { JeridSchoolAdminModule } from './modules/user-managment/jerid-school-admin/jerid-school-admin.module';
import { B2CClientModule } from './modules/user-managment/b2c-client/b2c-client.module';
import { SeedModule } from './database/seeds/seed.module';
import { EtablissementModule } from './modules/etablissement/etablissement.module';
import { HealthModule } from './health/health.module';
import { ResendModule } from './mailgun/resend.module';
import { DatabaseModule } from './database/database.module';
import { ChatModule } from './modules/chat/chat.module';
import { TimetableModule } from './modules/timetable/timetable.module';
import { SessionSchedulerModule } from './modules/timetable/session-scheduler.module';
import { ClassroomModule } from './modules/academic/classroom/classroom.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { NotificationModule } from './modules/notification/notification.module';
import { FlashcardsModule } from './modules/flashcards/flashcards.module';
import { UserControllerModule } from './gloabal/user-controller/user-controller.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DashboardCoreModule } from './modules/dashboard/dashboard-core.module';
import { CardModule } from './modules/card/card.module';
import { AIModule } from './modules/ai/ai.module';
import { UserModule } from './gloabal/user.module';
import { NotesModule } from './modules/notes/notes.module';
import { DirectVerifyModule } from './common/controllers/direct-verify.module';
import { CardTemplateModule } from './modules/card-template/card-template.module';
import { ServiceManagementModule } from './modules/service-management/service-management.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    UserModule,
    StudentModule,
    ParentModule,
    GradeModule,
    ClassModule,
    SubjectModule,
    AuthModule,
    AdminModule,
    TeacherModule,
    JeridSchoolAdminModule,
    SuperAdminModule,
    B2CClientModule,
    SeedModule,
    EtablissementModule,
    HealthModule,
    ResendModule,
    ChatModule,
    TimetableModule,
    SessionSchedulerModule,
    ClassroomModule,
    AttendanceModule,
    NotificationModule,
    FlashcardsModule,
    UserControllerModule,
    DashboardCoreModule,
    DashboardModule,
    CardModule,
    AIModule,
    NotesModule,
    DirectVerifyModule,
    CardTemplateModule,
    ServiceManagementModule,
  ],
  controllers: [],
})
export class AppModule {}
