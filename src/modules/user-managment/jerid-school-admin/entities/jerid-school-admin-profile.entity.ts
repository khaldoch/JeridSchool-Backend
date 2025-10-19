import { Entity, Column, OneToOne, JoinColumn } from 'typeorm';
import { UserEntity } from '../../../../gloabal/UserEntity';
import { BaseEntity } from '../../../../gloabal/base.entity';

/**
 * @entity JeridSchoolAdminProfile
 * @description Represents a Jerid School admin's profile in the system
 *
 * This entity stores Jerid School admin-specific properties and relationships
 * and is linked to the base UserEntity through composition.
 */
@Entity('jerid_school_admin_profile')
export class JeridSchoolAdminProfile extends BaseEntity {
  /**
   * The user this profile belongs to
   */
  @OneToOne(() => UserEntity, { eager: true })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column({ name: 'userId' })
  userId: string;

  constructor(partial?: Partial<JeridSchoolAdminProfile>) {
    super();
    if (partial) {
      Object.assign(this, partial);
    }
  }
}
