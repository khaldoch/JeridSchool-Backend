import { Entity, Column, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { UserEntity } from '../../../../gloabal/UserEntity';
import { Class } from '../../../academic/class/entities/class.entity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { ParentProfile } from '../../parent/entities/parent-profile.entity';
import { BaseEntity } from '../../../../gloabal/base.entity';

/**
 * @entity B2CClientProfile
 * @description Represents a B2C client's profile in the school system
 *
 * This entity stores B2C client-specific properties and relationships
 * and is linked to the base UserEntity through composition.
 */
@Entity('b2c_client_profile')
export class B2CClientProfile extends BaseEntity {
  /**
   * The user this profile belongs to
   */
  @OneToOne('UserEntity', 'b2cClientProfile', { eager: true })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column({ name: 'userId' })
  userId: string;

  /**
   * The date when the B2C client enrolled
   */
  @Column({ nullable: true })
  enrolledDate: Date;

  /**
   * The school name of the B2C client
   */
  @Column({ nullable: true })
  schoolName: string;

  /**
   * The establishment (school) where this B2C client is enrolled
   */
  @ManyToOne('Etablissement', 'b2cClientProfiles')
  @JoinColumn()
  etablissement: Etablissement;

  @Column({ nullable: true })
  etablissementId: string;

  constructor(partial?: Partial<B2CClientProfile>) {
    super();
    if (partial) {
      Object.assign(this, partial);
    }
  }
}
