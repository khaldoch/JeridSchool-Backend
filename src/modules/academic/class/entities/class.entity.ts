import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { Grade } from '../../../academic/grade/entities/grade.entity';
import { StudentProfile } from '../../../user-managment/student/entities/student-profile.entity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { EtablissementOwnedEntity } from '../../../../gloabal/base.entity';

/**
 * @entity Class
 * @description Represents a class in the school system
 *
 * This entity stores class information and relationships with grades and students
 */
@Entity()
export class Class extends EtablissementOwnedEntity {
  @Column()
  name: string;

  @Column({ type: 'uuid' })
  gradeId: string;

  @Column({ type: 'uuid' })
  supervisorId: string;

  @ManyToOne(() => Etablissement)
  @JoinColumn({ name: 'etablissementId' })
  etablissement: Etablissement;

  @ManyToOne(() => Grade, (grade) => grade.classes)
  grade: Grade;

  @OneToMany(() => StudentProfile, (studentProfile) => studentProfile.class)
  studentProfiles: StudentProfile[];

  /**
   * Getter for backward compatibility
   * Returns the student profiles as students
   */
  get students() {
    if (!this.studentProfiles) return [];

    // Return a simplified version of students for the frontend
    return this.studentProfiles.map((profile) => ({
      id: profile.userId,
      firstname: profile.user?.firstname,
      lastname: profile.user?.lastname,
      email: profile.user?.email,
    }));
  }

  /**
   * Setter for backward compatibility
   */
  set students(value: any[]) {
    // This is intentionally empty as we're using studentProfiles internally
  }
}
