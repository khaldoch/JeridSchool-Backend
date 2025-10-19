import { Role } from '../../../../auth/enums/role.enum';
import { UserEntity } from '../../../../gloabal/UserEntity';
import { Subject } from '../../../academic/subject/entities/subject.entity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { TeacherProfile } from './teacher-profile.entity';

/**
 * @class Teacher
 * @description Wrapper class for backward compatibility
 *
 * This class provides a compatibility layer for code that expects the old inheritance-based
 * Teacher entity. It combines properties from both UserEntity and TeacherProfile.
 */
export class Teacher {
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

  // Teacher-specific properties
  title: string;
  subjects: Subject[];
  etablissement: Etablissement;

  constructor(partial: Partial<Teacher>) {
    Object.assign(this, partial);
    this.role = Role.TEACHER;
  }

  /**
   * Creates a Teacher instance from separate UserEntity and TeacherProfile
   */
  static fromEntities(user: UserEntity, profile: TeacherProfile): Teacher {
    const teacher = new Teacher({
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

      // Teacher-specific properties
      title: profile.title,
      subjects: profile.subjects,
      etablissement: profile.etablissement,
    });

    return teacher;
  }

  /**
   * Converts this Teacher instance to a UserEntity
   */
  toUserEntity(): UserEntity {
    return new UserEntity({
      id: this.id,
      cin: this.cin,
      firstname: this.firstname,
      avatar: this.avatar,
      lastname: this.lastname,
      password: this.password,
      role: Role.TEACHER,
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
      type: 'Teacher', // Add the type field
    });
  }

  /**
   * Converts this Teacher instance to a TeacherProfile
   */
  toTeacherProfile(): Partial<TeacherProfile> {
    return {
      title: this.title,
      subjects: this.subjects,
      etablissement: this.etablissement,
      etablissementId: this.etablissementId,
      createdBy: this.createdBy,
      updatedBy: this.updatedBy,
    };
  }
}
