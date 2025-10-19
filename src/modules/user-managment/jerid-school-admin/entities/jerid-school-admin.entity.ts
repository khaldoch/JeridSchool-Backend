import { UserEntity } from '../../../../gloabal/UserEntity';
import { Role } from '../../../../auth/enums/role.enum';
import { JeridSchoolAdminProfile } from './jerid-school-admin-profile.entity';

/**
 * @class JeridSchoolAdmin
 * @description Wrapper class for backward compatibility
 *
 * This class provides a compatibility layer for code that expects the old inheritance-based
 * JeridSchoolAdmin entity. It combines properties from both UserEntity and JeridSchoolAdminProfile.
 */
export class JeridSchoolAdmin {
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
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
  etablissementId: string;

  constructor(partial?: Partial<JeridSchoolAdmin>) {
    if (partial) {
      Object.assign(this, partial);
    }
    this.role = Role.JERID_SCHOOL_ADMIN;
  }

  /**
   * Creates a JeridSchoolAdmin instance from separate UserEntity and JeridSchoolAdminProfile
   */
  static fromEntities(
    user: UserEntity,
    profile: JeridSchoolAdminProfile,
  ): JeridSchoolAdmin {
    const jeridSchoolAdmin = new JeridSchoolAdmin({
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
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      createdBy: user.createdBy,
      updatedBy: user.updatedBy,
      etablissementId: user.etablissementId,
    });

    return jeridSchoolAdmin;
  }

  /**
   * Converts this JeridSchoolAdmin instance to a UserEntity
   */
  toUserEntity(): UserEntity {
    return new UserEntity({
      id: this.id,
      cin: this.cin,
      firstname: this.firstname,
      avatar: this.avatar,
      lastname: this.lastname,
      password: this.password,
      role: Role.JERID_SCHOOL_ADMIN,
      email: this.email,
      gender: this.gender,
      birthday: this.birthday,
      isActive: this.isActive,
      userOnboarding: this.userOnboarding,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      createdBy: this.createdBy,
      updatedBy: this.updatedBy,
      etablissementId: this.etablissementId,
      type: 'JeridSchoolAdmin', // Add the type field
    });
  }

  /**
   * Converts this JeridSchoolAdmin instance to a JeridSchoolAdminProfile
   */
  toJeridSchoolAdminProfile(): Partial<JeridSchoolAdminProfile> {
    return {
      createdBy: this.createdBy,
      updatedBy: this.updatedBy,
    };
  }
}
