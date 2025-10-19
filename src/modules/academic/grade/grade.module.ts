import { Module } from '@nestjs/common';
import { GradeService } from './grade.service';
import { GradeController } from './grade.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Grade } from './entities/grade.entity';
import { Etablissement } from '../../etablissement/entities/etablissement.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Grade, Etablissement])],
  controllers: [GradeController],
  providers: [GradeService],
  exports: [GradeService], // Export GradeService for use in other modules
})
export class GradeModule {}
