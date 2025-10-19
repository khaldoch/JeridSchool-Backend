import { Role } from '../auth/enums/role.enum';
import { Entity, Column, OneToOne } from 'typeorm';
import { BaseEntity } from './base.entity';
import { AdminProfile } from '../modules/user-managment/admin/entities/admin-profile.entity';
import { ParentProfile } from '../modules/user-managment/parent/entities/parent-profile.entity';
import { StudentProfile } from '../modules/user-managment/student/entities/student-profile.entity';
import { B2CClientProfile } from '../modules/user-managment/b2c-client/entities/b2c-client-profile.entity';

/**
 * @entity UserEntity
 * @description Base user entity for all user types in the system
 *
 * This entity stores common user properties and is linked to specific profile
 * entities through composition.
 */
@Entity('user')
export class UserEntity extends BaseEntity {
  @OneToOne('AdminProfile', 'user')
  adminProfile: AdminProfile;

  @OneToOne('ParentProfile', 'user')
  parentProfile: ParentProfile;

  @OneToOne('StudentProfile', 'user')
  studentProfile: StudentProfile;

  @OneToOne('B2CClientProfile', 'user')
  b2cClientProfile: B2CClientProfile;

  @Column()
  cin: string;

  @Column()
  firstname: string;

  @Column({ nullable: true })
  avatar: string;

  @Column()
  lastname: string;

  @Column()
  password: string;

  @Column({ type: 'enum', enum: Role })
  role: Role;

  @Column({ unique: true })
  email: string;

  @Column()
  gender: string;

  @Column({ type: 'date', nullable: true })
  birthday: Date;

  @Column({ default: false })
  isActive: boolean;

  @Column({ default: true })
  userOnboarding: boolean;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ length: 2, default: 'XX' })
  language: string;

  @Column({ nullable: true })
  etablissementId: string;

  @Column()
  type: string;

  constructor(partial?: Partial<UserEntity>) {
    super();
    if (partial) {
      Object.assign(this, partial);
    }
  }
}
