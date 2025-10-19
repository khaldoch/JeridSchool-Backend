import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Etablissement } from './entities/etablissement.entity';
import { CardTemplate } from '../card-template/entities/card-template.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Etablissement, CardTemplate])],
  exports: [TypeOrmModule],
})
export class EtablissementEntityModule {}
