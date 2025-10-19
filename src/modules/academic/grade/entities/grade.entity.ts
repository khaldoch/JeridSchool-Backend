import { Entity, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { Class } from '../../class/entities/class.entity';
import { Etablissement } from '../../../../modules/etablissement/entities/etablissement.entity';
import { EtablissementOwnedEntity } from '../../../../gloabal/base.entity';

/**
 * @entity Grade
 * @description Represents a grade level in the school system
 *
 * This entity stores grade information and relationships with classes
 */
@Entity()
export class Grade extends EtablissementOwnedEntity {
  @Column()
  name: string;

  @OneToMany(() => Class, (class_) => class_.grade)
  classes: Class[];

  @ManyToOne(() => Etablissement)
  @JoinColumn({ name: 'etablissementId' })
  etablissement: Etablissement;
}
