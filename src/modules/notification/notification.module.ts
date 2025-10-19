import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationService } from './notification.service';
import { Notification } from './entities/notification.entity';
import { Student } from '../user-managment/student/entities/student.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Notification, Student])],
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}
