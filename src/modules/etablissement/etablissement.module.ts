import { Module, forwardRef } from '@nestjs/common';
import { EtablissementService } from './etablissement.service';
import { EtablissementController } from './etablissement.controller';
import { PublicEtablissementController } from './public-etablissement.controller';
import { EtablissementEntityModule } from './etablissement-entity.module';
import { TeacherModule } from '../user-managment/teacher/teacher.module';
import { AdminModule } from '../user-managment/admin/admin.module';
import { StudentModule } from '../user-managment/student/student.module';
import { SuperAdminModule } from '../user-managment/super-admin/super-admin.module';

@Module({
  imports: [
    EtablissementEntityModule,
    forwardRef(() => TeacherModule),
    forwardRef(() => AdminModule),
    forwardRef(() => StudentModule),
    forwardRef(() => SuperAdminModule),
  ],
  controllers: [EtablissementController, PublicEtablissementController],
  providers: [EtablissementService],
  exports: [EtablissementService],
})
export class EtablissementModule {}
