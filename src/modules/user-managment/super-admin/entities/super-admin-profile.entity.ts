import { Entity, Column, OneToOne, JoinColumn, OneToMany } from 'typeorm';
import { UserEntity } from '../../../../gloabal/UserEntity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { BaseEntity } from '../../../../gloabal/base.entity';

/**
 * @entity SuperAdminProfile
 * @description Represents a super admin's profile in the school system
 *
 * This entity stores super admin-specific properties and relationships
 * and is linked to the base UserEntity through composition.
 */
@Entity('super_admin_profile')
export class SuperAdminProfile extends BaseEntity {
  /**
   * The user this profile belongs to
   */
  @OneToOne(() => UserEntity, { eager: true })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column({ name: 'userId' })
  userId: string;

  /**
   * The establishments managed by this super admin
   */
  @OneToMany(
    () => Etablissement,
    (etablissement) => etablissement.superAdminProfile,
  )
  etablissements: Etablissement[];

  constructor(partial?: Partial<SuperAdminProfile>) {
    super();
    if (partial) {
      Object.assign(this, partial);
    }
  }
}
