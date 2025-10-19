import {
  Entity,
  Column,
  OneToOne,
  JoinColumn,
  ManyToOne,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { UserEntity } from '../../../../gloabal/UserEntity';
import { Subject } from '../../../academic/subject/entities/subject.entity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { BaseEntity } from '../../../../gloabal/base.entity';

/**
 * @entity TeacherProfile
 * @description Represents a teacher's profile in the school system
 *
 * This entity stores teacher-specific properties and relationships
 * and is linked to the base UserEntity through composition.
 */
@Entity('teacher_profile')
export class TeacherProfile extends BaseEntity {
  /**
   * The user this profile belongs to
   */
  @OneToOne(() => UserEntity, { eager: true })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column({ name: 'userId' })
  userId: string;

  /**
   * Professional title of the teacher (e.g., Professor, Dr., etc.)
   * @type {string}
   */
  @Column()
  title: string;

  /**
   * The subjects taught by this teacher
   * Many-to-Many relationship with Subject entity
   *
   * @type {Subject[]}
   * @relation many-to-many
   */
  @ManyToMany(() => Subject, { eager: true })
  @JoinTable({
    name: 'teacher_subjects',
    joinColumn: { name: 'teacher_profile_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'subject_id', referencedColumnName: 'id' },
  })
  subjects: Subject[];

  /**
   * The establishment (school) where this teacher works
   * Many-to-One relationship with Establishment entity
   *
   * @type {Etablissement}
   * @relation many-to-one
   */
  @ManyToOne(
    () => Etablissement,
    (etablissement) => etablissement.teacherProfiles,
    {
      eager: true,
    },
  )
  @JoinColumn({ name: 'etablissementId' })
  etablissement: Etablissement;

  @Column({ nullable: true })
  etablissementId: string;

  constructor(partial?: Partial<TeacherProfile>) {
    super();
    if (partial) {
      Object.assign(this, partial);
    }
  }
}
