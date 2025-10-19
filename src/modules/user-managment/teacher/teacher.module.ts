import { Module, forwardRef } from '@nestjs/common';
import { TeacherService } from './teacher.service';
import { TeacherController } from './teacher.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubjectModule } from 'src/modules/academic/subject/subject.module';
import { Etablissement } from 'src/modules/etablissement/entities/etablissement.entity';
import { ResendModule } from '@/mailgun/resend.module';
import { EtablissementEntityModule } from 'src/modules/etablissement/etablissement-entity.module';
import { UserEntity } from '../../../gloabal/UserEntity';
import { TeacherProfile } from './entities/teacher-profile.entity';
import { Teacher } from './entities/teacher.entity';
import { Subject } from 'src/modules/academic/subject/entities/subject.entity';
import { UserModule } from '../../../gloabal/user.module';
import { ActivityLoggerModule } from '@/modules/dashboard/activity-logger.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      TeacherProfile,
      Teacher,
      Subject,
      Etablissement,
    ]),
    EtablissementEntityModule,
    forwardRef(() => SubjectModule),
    ResendModule,
    forwardRef(() => UserModule),
    ActivityLoggerModule,
  ],
  controllers: [TeacherController],
  providers: [TeacherService],
  exports: [TeacherService, TypeOrmModule],
})
export class TeacherModule {}
