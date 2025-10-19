import { UserEntity } from '../../../../gloabal/UserEntity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { Role } from '../../../../auth/enums/role.enum';
import { B2CClientProfile } from './b2c-client-profile.entity';

/**
 * @class B2CClient
 * @description Wrapper class for backward compatibility
 *
 * This class provides a compatibility layer for code that expects the old inheritance-based
 * B2CClient entity. It combines properties from both UserEntity and B2CClientProfile.
 */
export class B2CClient {
  // User properties
  id: string;
  cin?: string; // Optional CIN for B2C clients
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

  // B2CClient-specific properties
  enrolledDate: Date;
  schoolName: string;
  etablissement: Etablissement;

  constructor(partial: Partial<B2CClient>) {
    Object.assign(this, partial);
    this.role = Role.B2C_CLIENT;
    // Set default etablissement ID for B2C clients
    if (!this.etablissementId) {
      this.etablissementId = 'ac32b3ce-106b-4c57-a840-69d530479171';
    }
  }

  /**
   * Creates a B2CClient instance from separate UserEntity and B2CClientProfile
   */
  static fromEntities(user: UserEntity, profile: B2CClientProfile): B2CClient {
    const b2cClient = new B2CClient({
      // User properties
      id: user.id,
      cin: user.cin, // Include CIN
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

      // B2CClient-specific properties
      enrolledDate: profile.enrolledDate,
      schoolName: profile.schoolName,
      etablissement: profile.etablissement,
    });

    return b2cClient;
  }

  /**
   * Converts this B2CClient instance to a UserEntity
   */
  toUserEntity(): UserEntity {
    return new UserEntity({
      id: this.id,
      cin: this.cin || '', // Use CIN if provided, otherwise empty string
      firstname: this.firstname,
      avatar: this.avatar,
      lastname: this.lastname,
      password: this.password,
      role: Role.B2C_CLIENT,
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
      etablissementId:
        this.etablissementId || 'ac32b3ce-106b-4c57-a840-69d530479171',
      type: 'B2CClient', // Add the type field
    });
  }

  /**
   * Converts this B2CClient instance to a B2CClientProfile
   */
  toB2CClientProfile(): Partial<B2CClientProfile> {
    return {
      enrolledDate: this.enrolledDate,
      schoolName: this.schoolName,
      etablissementId:
        this.etablissementId || 'ac32b3ce-106b-4c57-a840-69d530479171',
      createdBy: this.createdBy,
      updatedBy: this.updatedBy,
    };
  }
}
