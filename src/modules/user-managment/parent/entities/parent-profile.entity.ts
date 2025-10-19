import { Entity, Column, OneToOne, JoinColumn, OneToMany } from 'typeorm';
import { UserEntity } from '../../../../gloabal/UserEntity';
import { StudentProfile } from '../../student/entities/student-profile.entity';
import { BaseEntity } from '../../../../gloabal/base.entity';

/**
 * @entity ParentProfile
 * @description Represents a parent's profile in the school system
 *
 * This entity stores parent-specific properties and relationships
 * and is linked to the base UserEntity through composition.
 */
@Entity('parent_profile')
export class ParentProfile extends BaseEntity {
  /**
   * The user this profile belongs to
   */
  @OneToOne('UserEntity', 'parentProfile', { eager: true })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column({ name: 'userId' })
  userId: string;

  /**
   * The students associated with this parent
   */
  @OneToMany('StudentProfile', 'parent')
  students: StudentProfile[];

  constructor(partial?: Partial<ParentProfile>) {
    super();
    if (partial) {
      Object.assign(this, partial);
    }
  }
}
