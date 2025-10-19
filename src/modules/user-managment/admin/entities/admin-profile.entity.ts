import { Entity, Column, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { UserEntity } from '../../../../gloabal/UserEntity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { BaseEntity } from '../../../../gloabal/base.entity';

/**
 * @entity AdminProfile
 * @description Represents an admin's profile in the school system
 *
 * This entity stores admin-specific properties and relationships
 * and is linked to the base UserEntity through composition.
 */
@Entity('admin_profile')
export class AdminProfile extends BaseEntity {
  /**
   * The user this profile belongs to
   */
  @OneToOne('UserEntity', 'adminProfile', { eager: true })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column({ name: 'userId' })
  userId: string;

  /**
   * The establishment this admin manages
   */
  @ManyToOne('Etablissement', 'adminProfiles')
  @JoinColumn()
  etablissement: Etablissement;

  @Column({ nullable: true })
  etablissementId: string;

  constructor(partial?: Partial<AdminProfile>) {
    super();
    if (partial) {
      Object.assign(this, partial);
    }
  }
}
