import {
  Entity,
  Column,
  ManyToMany,
  ManyToOne,
  JoinColumn,
  JoinTable,
} from 'typeorm';
import { TeacherProfile } from '../../../user-managment/teacher/entities/teacher-profile.entity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { EtablissementOwnedEntity } from '../../../../gloabal/base.entity';

/**
 * @entity Subject
 * @description Represents a subject taught in the school system
 *
 * This entity stores subject information and relationships with teachers
 */
@Entity()
export class Subject extends EtablissementOwnedEntity {
  @Column()
  name: string;

  @ManyToMany(() => TeacherProfile, (teacherProfile) => teacherProfile.subjects)
  @JoinTable({
    name: 'teacher_subjects',
    joinColumn: { name: 'subject_id', referencedColumnName: 'id' },
    inverseJoinColumn: {
      name: 'teacher_profile_id',
      referencedColumnName: 'id',
    },
  })
  teacherProfiles: TeacherProfile[];

  /**
   * Getter for backward compatibility with the frontend
   * Returns the teacher profiles as teachers
   */
  get teachers() {
    if (!this.teacherProfiles) return [];

    // Return a simplified version of teachers for the frontend
    return this.teacherProfiles.map((profile) => ({
      id: profile.userId,
      firstname: profile.user?.firstname,
      lastname: profile.user?.lastname,
      email: profile.user?.email,
      title: profile.title,
    }));
  }

  /**
   * Setter for backward compatibility
   * This is a no-op as we're using teacherProfiles internally
   */
  set teachers(value: any[]) {
    // This is intentionally empty as we're using teacherProfiles internally
  }

  @ManyToOne(() => Etablissement)
  @JoinColumn({ name: 'etablissementId' })
  etablissement: Etablissement;
}
