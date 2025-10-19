import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttendanceService } from './attendance.service';
import { AttendanceController } from './attendance.controller';
import { Attendance } from './entities/attendance.entity';
import { TimetableModule } from '../timetable/timetable.module';
import { Session } from '../timetable/entities/session.entity';
import { TeacherProfile } from '../user-managment/teacher/entities/teacher-profile.entity';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Attendance, Session, TeacherProfile]),
    TimetableModule,
    NotificationModule,
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
