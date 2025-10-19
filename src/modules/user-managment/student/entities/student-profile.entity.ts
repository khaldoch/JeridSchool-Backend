import { Entity, Column, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { UserEntity } from '../../../../gloabal/UserEntity';
import { Class } from '../../../academic/class/entities/class.entity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { ParentProfile } from '../../parent/entities/parent-profile.entity';
import { BaseEntity } from '../../../../gloabal/base.entity';

/**
 * @entity StudentProfile
 * @description Represents a student's profile in the school system
 *
 * This entity stores student-specific properties and relationships
 * and is linked to the base UserEntity through composition.
 */
@Entity('student_profile')
export class StudentProfile extends BaseEntity {
  /**
   * The user this profile belongs to
   */
  @OneToOne('UserEntity', 'studentProfile', { eager: true })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column({ name: 'userId' })
  userId: string;

  /**
   * The student's grade level
   */
  @Column({ nullable: true })
  gradeLevel: string;

  /**
   * The date when the student enrolled
   */
  @Column({ nullable: true })
  enrolledDate: Date;

  /**
   * Whether the student has paid their fees
   */
  @Column({ default: false })
  isPaid: boolean;

  /**
   * The parent of this student
   */
  @ManyToOne('ParentProfile', 'students', {
    nullable: true,
  })
  parent: ParentProfile;

  @Column({ nullable: true })
  parentId: string;

  /**
   * The class this student belongs to
   */
  @ManyToOne('Class', 'studentProfiles')
  class: Class;

  @Column({ nullable: true })
  classId: string;

  /**
   * The establishment (school) where this student is enrolled
   */
  @ManyToOne('Etablissement', 'studentProfiles')
  @JoinColumn()
  etablissement: Etablissement;

  @Column({ nullable: true })
  etablissementId: string;

  constructor(partial?: Partial<StudentProfile>) {
    super();
    if (partial) {
      Object.assign(this, partial);
    }
  }
}
