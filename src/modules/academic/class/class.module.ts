import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassService } from './class.service';
import { ClassController } from './class.controller';
import { Class } from './entities/class.entity';
import { Grade } from '../grade/entities/grade.entity';
import { TeacherProfile } from '../../user-managment/teacher/entities/teacher-profile.entity';
import { UserEntity } from '../../../gloabal/UserEntity';
import { Etablissement } from '../../etablissement/entities/etablissement.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Class,
      Grade,
      TeacherProfile,
      UserEntity,
      Etablissement,
    ]), // Register entities
  ],
  controllers: [ClassController],
  providers: [ClassService],
  exports: [ClassService], // Export ClassService for use in other modules
})
export class ClassModule {}
