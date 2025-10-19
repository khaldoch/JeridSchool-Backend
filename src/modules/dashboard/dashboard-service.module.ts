import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardService } from './dashboard.service';
import { StudentModule } from '../user-managment/student/student.module';
import { TeacherModule } from '../user-managment/teacher/teacher.module';
import { AdminModule } from '../user-managment/admin/admin.module';
import { ParentModule } from '../user-managment/parent/parent.module';
import { ClassModule } from '../academic/class/class.module';
import { SubjectModule } from '../academic/subject/subject.module';
import { GradeModule } from '../academic/grade/grade.module';
import { ClassroomModule } from '../academic/classroom/classroom.module';
import { AttendanceModule } from '../attendance/attendance.module';
import { EtablissementModule } from '../etablissement/etablissement.module';
import { DashboardCoreModule } from './dashboard-core.module';
import { UserEntity } from '../../gloabal/UserEntity';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity]),
    DashboardCoreModule,
    forwardRef(() => StudentModule),
    forwardRef(() => TeacherModule),
    AdminModule,
    ParentModule,
    ClassModule,
    SubjectModule,
    GradeModule,
    ClassroomModule,
    AttendanceModule,
    EtablissementModule,
  ],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardServiceModule {}
