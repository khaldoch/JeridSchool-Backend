import { Module, forwardRef, MiddlewareConsumer } from '@nestjs/common';
import { SubjectService } from './subject.service';
import { SubjectController } from './subject.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subject } from './entities/subject.entity';
import { TeacherModule } from 'src/modules/user-managment/teacher/teacher.module';
import { UserInfoMiddleware } from 'src/auth/middleware/user-info.middleware';
import { EtablissementModule } from 'src/modules/etablissement/etablissement.module';
import { EtablissementEntityModule } from 'src/modules/etablissement/etablissement-entity.module';
import { TeacherProfile } from 'src/modules/user-managment/teacher/entities/teacher-profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Subject, TeacherProfile]),
    EtablissementEntityModule,
    forwardRef(() => TeacherModule), // Use forwardRef here
    forwardRef(() => EtablissementModule), // Use forwardRef here too
  ],
  controllers: [SubjectController],
  providers: [SubjectService],
  exports: [TypeOrmModule, SubjectService], // Also export SubjectService if needed by TeacherModule
})
export class SubjectModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply UserInfoMiddleware to all routes
    consumer.apply(UserInfoMiddleware).forRoutes(SubjectController);
  }
}
