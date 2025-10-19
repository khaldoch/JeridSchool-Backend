import { UserEntity } from '../../../../gloabal/UserEntity';
import { Role } from '../../../../auth/enums/role.enum';
import { ParentProfile } from './parent-profile.entity';
import { StudentProfile } from '../../student/entities/student-profile.entity';

/**
 * @class Parent
 * @description Wrapper class for backward compatibility
 *
 * This class provides a compatibility layer for code that expects the old inheritance-based
 * Parent entity. It combines properties from both UserEntity and ParentProfile.
 */
export class Parent {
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

  // Parent-specific properties
  students: StudentProfile[];

  constructor(partial: Partial<Parent>) {
    Object.assign(this, partial);
    this.role = Role.PARENT;
  }

  /**
   * Creates a Parent instance from separate UserEntity and ParentProfile
   */
  static fromEntities(user: UserEntity, profile: ParentProfile): Parent {
    const parent = new Parent({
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

      // Parent-specific properties
      students: profile.students,
    });

    return parent;
  }

  /**
   * Converts this Parent instance to a UserEntity
   */
  toUserEntity(): UserEntity {
    return new UserEntity({
      id: this.id,
      cin: this.cin,
      firstname: this.firstname,
      avatar: this.avatar,
      lastname: this.lastname,
      password: this.password,
      role: Role.PARENT,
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
      type: 'Parent', // Add the type field
    });
  }

  /**
   * Converts this Parent instance to a ParentProfile
   */
  toParentProfile(): Partial<ParentProfile> {
    return {
      students: this.students,
      createdBy: this.createdBy,
      updatedBy: this.updatedBy,
    };
  }
}
