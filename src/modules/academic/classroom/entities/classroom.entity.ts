import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { EtablissementOwnedEntity } from '../../../../gloabal/base.entity';

/**
 * @entity Classroom
 * @description Represents a physical classroom in the school
 *
 * This entity stores classroom information and relationships with establishments
 */
@Entity()
export class Classroom extends EtablissementOwnedEntity {
  @ApiProperty({ description: 'Name of the classroom' })
  @Column()
  name: string;

  @ApiProperty({
    description: 'Type of classroom (e.g., Regular, Lab, Computer Room)',
  })
  @Column()
  type: string;

  @ApiProperty({
    description: 'Capacity of the classroom (number of students)',
  })
  @Column({ type: 'int', default: 0 })
  capacity: number;

  @ApiProperty({ description: 'Floor number where the classroom is located' })
  @Column({ nullable: true })
  floor: string;

  @ApiProperty({
    description: 'Building name or number where the classroom is located',
  })
  @Column({ nullable: true })
  building: string;

  @ApiProperty({ description: 'Additional features of the classroom' })
  @Column({ type: 'text', nullable: true, default: '' })
  featuresText: string;

  // Virtual property for features array
  get features(): string[] {
    return this.featuresText ? this.featuresText.split(',') : [];
  }

  set features(value: string[]) {
    this.featuresText = value ? value.join(',') : '';
  }

  @ApiProperty({ description: 'Notes about the classroom' })
  @Column({ type: 'text', nullable: true })
  notes: string;

  @ApiProperty({ description: 'Whether the classroom is active' })
  @Column({ default: true })
  isActive: boolean;

  @ManyToOne(() => Etablissement, (etablissement) => etablissement.classrooms)
  @JoinColumn({ name: 'etablissementId' })
  etablissement: Etablissement;
}
