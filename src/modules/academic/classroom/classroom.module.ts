import { Module, MiddlewareConsumer, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassroomService } from './classroom.service';
import { ClassroomController } from './classroom.controller';
import { ClassroomSingularController } from './classroom.controller.singular';
import { Classroom } from './entities/classroom.entity';
import { EtablissementModule } from '../../etablissement/etablissement.module';
import { UserInfoMiddleware } from '@/auth/middleware/user-info.middleware';

@Module({
  imports: [
    TypeOrmModule.forFeature([Classroom]),
    forwardRef(() => EtablissementModule),
  ],
  controllers: [ClassroomController, ClassroomSingularController],
  providers: [ClassroomService],
  exports: [ClassroomService],
})
export class ClassroomModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(UserInfoMiddleware)
      .forRoutes(ClassroomController, ClassroomSingularController);
  }
}
