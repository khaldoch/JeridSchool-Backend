import { UserEntity } from '../../../../gloabal/UserEntity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { Role } from '../../../../auth/enums/role.enum';
import { SuperAdminProfile } from './super-admin-profile.entity';

/**
 * @class SuperAdmin
 * @description Wrapper class for backward compatibility
 *
 * This class provides a compatibility layer for code that expects the old inheritance-based
 * SuperAdmin entity. It combines properties from both UserEntity and SuperAdminProfile.
 */
export class SuperAdmin {
  // User properties
  id: string;
  cin: string;
  firstname: string;
  avatar: string;
  lastname: string;
  password: string;
  role: Role;
  email: string;
  gender: string;
  birthday: Date;
  isActive: boolean;
  userOnboarding: boolean;
  address: string;
  phone: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
  etablissementId: string;

  // SuperAdmin-specific properties
  etablissements: Etablissement[];

  constructor(partial: Partial<SuperAdmin>) {
    Object.assign(this, partial);
    this.role = Role.SUPER_ADMIN;
  }

  /**
   * Creates a SuperAdmin instance from separate UserEntity and SuperAdminProfile
   */
  static fromEntities(
    user: UserEntity,
    profile: SuperAdminProfile,
  ): SuperAdmin {
    const superAdmin = new SuperAdmin({
      // User properties
      id: user.id,
      cin: user.cin,
      firstname: user.firstname,
      avatar: user.avatar,
      lastname: user.lastname,
      password: user.password,
      role: user.role,
      email: user.email,
      gender: user.gender,
      birthday: user.birthday,
      isActive: user.isActive,
      userOnboarding: user.userOnboarding,
      address: user.address,
      phone: user.phone,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      createdBy: user.createdBy,
      updatedBy: user.updatedBy,
      etablissementId: user.etablissementId,

      // SuperAdmin-specific properties
      etablissements: profile.etablissements,
    });

    return superAdmin;
  }

  /**
   * Converts this SuperAdmin instance to a UserEntity
   */
  toUserEntity(): UserEntity {
    return new UserEntity({
      id: this.id,
      cin: this.cin,
      firstname: this.firstname,
      avatar: this.avatar,
      lastname: this.lastname,
      password: this.password,
      role: Role.SUPER_ADMIN,
      email: this.email,
      gender: this.gender,
      birthday: this.birthday,
      isActive: this.isActive,
      userOnboarding: this.userOnboarding,
      address: this.address,
      phone: this.phone,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      createdBy: this.createdBy,
      updatedBy: this.updatedBy,
      etablissementId: this.etablissementId,
      type: 'SuperAdmin', // Set the type for database compatibility
    });
  }

  /**
   * Converts this SuperAdmin instance to a SuperAdminProfile
   */
  toSuperAdminProfile(): Partial<SuperAdminProfile> {
    return {
      etablissements: this.etablissements || [],
      createdBy: this.createdBy,
      updatedBy: this.updatedBy,
    };
  }
}
