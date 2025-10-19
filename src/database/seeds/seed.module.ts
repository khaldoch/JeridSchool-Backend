import { Module } from '@nestjs/common';
import { CommandModule } from 'nestjs-command';
import { SeedCommand } from './seed.command';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Etablissement } from '../../modules/etablissement/entities/etablissement.entity';
import { SuperAdmin } from '../../modules/user-managment/super-admin/entities/super-admin.entity';
import { Admin } from '../../modules/user-managment/admin/entities/admin.entity';
import { Teacher } from '../../modules/user-managment/teacher/entities/teacher.entity';
import { Parent } from '../../modules/user-managment/parent/entities/parent.entity';
import { Student } from '../../modules/user-managment/student/entities/student.entity';
import { Subject } from '../../modules/academic/subject/entities/subject.entity';
import { Grade } from '../../modules/academic/grade/entities/grade.entity';
import { Class } from '../../modules/academic/class/entities/class.entity';

@Module({
  imports: [
    CommandModule,
    TypeOrmModule.forFeature([
      Etablissement,
      SuperAdmin,
      Admin,
      Teacher,
      Parent,
      Student,
      Subject,
      Grade,
      Class,
    ]),
  ],
  providers: [SeedCommand],
  exports: [SeedCommand],
})
export class SeedModule {}
