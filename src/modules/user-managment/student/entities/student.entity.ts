import { Class } from '../../../academic/class/entities/class.entity';
import { UserEntity } from '../../../../gloabal/UserEntity';
import { Etablissement } from '../../../etablissement/entities/etablissement.entity';
import { Role } from '../../../../auth/enums/role.enum';
import { StudentProfile } from './student-profile.entity';
import { ParentProfile } from '../../parent/entities/parent-profile.entity';

/**
 * @class Student
 * @description Wrapper class for backward compatibility
 *
 * This class provides a compatibility layer for code that expects the old inheritance-based
 * Student entity. It combines properties from both UserEntity and StudentProfile.
 */
export class Student {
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

  // Student-specific properties
  gradeLevel: string;
  enrolledDate: Date;
  isPaid: boolean;
  parent: ParentProfile;
  class: Class;
  etablissement: Etablissement;

  constructor(partial: Partial<Student>) {
    Object.assign(this, partial);
    this.role = Role.STUDENT;
  }

  /**
   * Creates a Student instance from separate UserEntity and StudentProfile
   */
  static fromEntities(user: UserEntity, profile: StudentProfile): Student {
    const student = new Student({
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

      // Student-specific properties
      gradeLevel: profile.gradeLevel,
      enrolledDate: profile.enrolledDate,
      isPaid: profile.isPaid,
      parent: profile.parent,
      class: profile.class,
      etablissement: profile.etablissement,
    });

    return student;
  }

  /**
   * Converts this Student instance to a UserEntity
   */
  toUserEntity(): UserEntity {
    return new UserEntity({
      id: this.id,
      cin: this.cin,
      firstname: this.firstname,
      avatar: this.avatar,
      lastname: this.lastname,
      password: this.password,
      role: Role.STUDENT,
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
      type: 'Student', // Add the type field
    });
  }

  /**
   * Converts this Student instance to a StudentProfile
   */
  toStudentProfile(): Partial<StudentProfile> {
    // Extract parentId from parent if it exists
    let parentId = null;
    if (this.parent) {
      // If parent is a ParentProfile, use its userId
      if (
        this.parent &&
        typeof this.parent === 'object' &&
        'userId' in this.parent
      ) {
        parentId = this.parent.userId;
      }
      // If parent is a Parent wrapper, use its id
      else if (
        this.parent &&
        typeof this.parent === 'object' &&
        'id' in this.parent
      ) {
        parentId = (this.parent as any).id;
      }
    }

    // Extract classId from class if it exists
    let classId = null;
    if (this.class && typeof this.class === 'object' && 'id' in this.class) {
      classId = (this.class as any).id;
    }

    return {
      gradeLevel: this.gradeLevel,
      enrolledDate: this.enrolledDate,
      isPaid: this.isPaid,
      parentId: parentId,
      classId: classId,
      etablissementId: this.etablissementId,
      createdBy: this.createdBy,
      updatedBy: this.updatedBy,
    };
  }
}
