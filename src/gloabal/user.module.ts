import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from './UserEntity';
import { UserRepository } from './user.repository';
import { TeacherProfile } from '../modules/user-managment/teacher/entities/teacher-profile.entity';
import { StudentProfile } from '../modules/user-managment/student/entities/student-profile.entity';
import { ParentProfile } from '../modules/user-managment/parent/entities/parent-profile.entity';
import { AdminProfile } from '../modules/user-managment/admin/entities/admin-profile.entity';
import { SuperAdminProfile } from '../modules/user-managment/super-admin/entities/super-admin-profile.entity';
import { JeridSchoolAdminProfile } from '../modules/user-managment/jerid-school-admin/entities/jerid-school-admin-profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      TeacherProfile,
      StudentProfile,
      ParentProfile,
      AdminProfile,
      SuperAdminProfile,
      JeridSchoolAdminProfile,
    ]),
  ],
  providers: [UserRepository],
  exports: [UserRepository, TypeOrmModule],
})
export class UserModule {}
