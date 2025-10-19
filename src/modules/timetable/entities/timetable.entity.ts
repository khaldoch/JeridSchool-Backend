import { Entity, Column, OneToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Etablissement } from '../../etablissement/entities/etablissement.entity';
import { EtablissementOwnedEntity } from '../../../gloabal/base.entity';

/**
 * @entity Timetable
 * @description Represents a timetable for an establishment
 *
 * This entity stores timetable data as JSON and relationships with establishments
 */
@Entity()
export class Timetable extends EtablissementOwnedEntity {
  @ApiProperty({ description: 'Timetable data stored as JSON' })
  @Column({ type: 'jsonb', nullable: true })
  data: any;

  @ApiProperty({
    description: 'Input data for timetable generation stored as JSON string',
  })
  @Column({ type: 'jsonb', nullable: true })
  inputData: any;

  @ApiProperty({ description: 'Description of the timetable' })
  @Column({ nullable: true })
  description: string;

  @ApiProperty({ description: 'Academic year of the timetable' })
  @Column({ nullable: true })
  academicYear: string;

  @ApiProperty({ description: 'Whether the timetable is active' })
  @Column({ default: true })
  isActive: boolean;

  @OneToOne(() => Etablissement)
  @JoinColumn()
  etablissement: Etablissement;
}
