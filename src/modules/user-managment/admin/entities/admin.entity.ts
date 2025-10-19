import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { UserEntity } from '../../../../gloabal/UserEntity';
import { Role } from '../../../../auth/enums/role.enum';
import { AdminProfile } from './admin-profile.entity';

/**
 * @class Admin
 * @description Wrapper class for backward compatibility
 *
 * This class provides a compatibility layer for code that expects the old inheritance-based
 * Admin entity. It combines properties from both UserEntity and AdminProfile.
 */
export class Admin {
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

  // Admin-specific properties
  etablissement: Etablissement;

  constructor(partial: Partial<Admin>) {
    Object.assign(this, partial);
    this.role = Role.ADMIN;
  }

  /**
   * Creates an Admin instance from separate UserEntity and AdminProfile
   */
  static fromEntities(user: UserEntity, profile: AdminProfile): Admin {
    const admin = new Admin({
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

      // Admin-specific properties
      etablissement: profile.etablissement,
    });

    return admin;
  }

  /**
   * Converts this Admin instance to a UserEntity
   */
  toUserEntity(): UserEntity {
    return new UserEntity({
      id: this.id,
      cin: this.cin,
      firstname: this.firstname,
      avatar: this.avatar,
      lastname: this.lastname,
      password: this.password,
      role: Role.ADMIN,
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
      type: 'Admin', // Add the type field
    });
  }

  /**
   * Converts this Admin instance to an AdminProfile
   */
  toAdminProfile(): Partial<AdminProfile> {
    return {
      etablissement: this.etablissement,
      etablissementId: this.etablissementId,
      createdBy: this.createdBy,
      updatedBy: this.updatedBy,
    };
  }
}
