import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from './UserEntity';
import { Role } from '../auth/enums/role.enum';
import { TeacherProfile } from '../modules/user-managment/teacher/entities/teacher-profile.entity';
import { StudentProfile } from '../modules/user-managment/student/entities/student-profile.entity';
import { ParentProfile } from '../modules/user-managment/parent/entities/parent-profile.entity';
import { AdminProfile } from '../modules/user-managment/admin/entities/admin-profile.entity';
import { SuperAdminProfile } from '../modules/user-managment/super-admin/entities/super-admin-profile.entity';
import { JeridSchoolAdminProfile } from '../modules/user-managment/jerid-school-admin/entities/jerid-school-admin-profile.entity';
import { Teacher } from '../modules/user-managment/teacher/entities/teacher.entity';
import { Student } from '../modules/user-managment/student/entities/student.entity';
import { Parent } from '../modules/user-managment/parent/entities/parent.entity';
import { Admin } from '../modules/user-managment/admin/entities/admin.entity';
import { SuperAdmin } from '../modules/user-managment/super-admin/entities/super-admin.entity';
import { JeridSchoolAdmin } from '../modules/user-managment/jerid-school-admin/entities/jerid-school-admin.entity';

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(UserEntity)
    private userRepository: Repository<UserEntity>,
    @InjectRepository(TeacherProfile)
    private teacherProfileRepository: Repository<TeacherProfile>,
    @InjectRepository(StudentProfile)
    private studentProfileRepository: Repository<StudentProfile>,
    @InjectRepository(ParentProfile)
    private parentProfileRepository: Repository<ParentProfile>,
    @InjectRepository(AdminProfile)
    private adminProfileRepository: Repository<AdminProfile>,
    @InjectRepository(SuperAdminProfile)
    private superAdminProfileRepository: Repository<SuperAdminProfile>,
    @InjectRepository(JeridSchoolAdminProfile)
    private jeridSchoolAdminProfileRepository: Repository<JeridSchoolAdminProfile>,
  ) {}

  // Generic methods for UserEntity
  async findUserById(id: string): Promise<UserEntity | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async findUserByEmail(email: string): Promise<UserEntity | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async saveUser(user: UserEntity): Promise<UserEntity> {
    return this.userRepository.save(user);
  }

  // Teacher methods
  async findTeacherById(id: string): Promise<Teacher | null> {
    const user = await this.userRepository.findOne({
      where: { id, role: Role.TEACHER },
    });

    if (!user) return null;

    const profile = await this.teacherProfileRepository.findOne({
      where: { userId: id },
      relations: ['subjects', 'etablissement'],
    });

    if (!profile) return null;

    return Teacher.fromEntities(user, profile);
  }

  async saveTeacher(teacher: Teacher): Promise<Teacher> {
    try {
      console.log('Saving teacher:', { ...teacher, password: '[REDACTED]' });

      // Save the user entity first
      const userEntity = teacher.toUserEntity();
      const savedUser = await this.userRepository.save(userEntity);

      // Check if there's already a profile for this user
      const existingProfile = await this.teacherProfileRepository.findOne({
        where: { userId: savedUser.id },
      });

      if (existingProfile) {
        console.log('Found existing teacher profile:', existingProfile);

        // Update the existing profile
        const teacherProfile = teacher.toTeacherProfile();

        // Preserve the ID and userId
        const profileId = existingProfile.id;
        const userId = existingProfile.userId;

        // Merge the profiles
        Object.assign(existingProfile, teacherProfile);

        // Restore the ID and userId
        existingProfile.id = profileId;
        existingProfile.userId = userId;

        console.log('Updated teacher profile to save:', existingProfile);
        const savedProfile =
          await this.teacherProfileRepository.save(existingProfile);
        console.log('Saved teacher profile:', savedProfile);

        return Teacher.fromEntities(savedUser, savedProfile as TeacherProfile);
      } else {
        console.log('No existing teacher profile found, creating new one');

        // Create a new profile
        const teacherProfile = teacher.toTeacherProfile();
        teacherProfile.userId = savedUser.id;

        console.log('New teacher profile to save:', teacherProfile);
        const savedProfile =
          await this.teacherProfileRepository.save(teacherProfile);
        console.log('Saved new teacher profile:', savedProfile);

        return Teacher.fromEntities(savedUser, savedProfile as TeacherProfile);
      }
    } catch (error) {
      console.error('Error saving teacher:', error);
      throw new Error(`Failed to save teacher: ${error.message}`);
    }
  }

  // Student methods
  async findStudentById(id: string): Promise<Student | null> {
    const user = await this.userRepository.findOne({
      where: { id, role: Role.STUDENT },
    });

    if (!user) return null;

    const profile = await this.studentProfileRepository.findOne({
      where: { userId: id },
      relations: ['parent', 'class', 'etablissement'],
    });

    if (!profile) return null;

    return Student.fromEntities(user, profile);
  }

  async saveStudent(student: Student): Promise<Student> {
    try {
      console.log('Saving student:', { ...student, password: '[REDACTED]' });

      // Save the user entity first
      const userEntity = student.toUserEntity();
      console.log('User entity to save:', {
        ...userEntity,
        password: '[REDACTED]',
      });
      const savedUser = await this.userRepository.save(userEntity);
      console.log('Saved user entity:', {
        ...savedUser,
        password: '[REDACTED]',
      });

      try {
        // Find existing profile or create a new one
        const existingProfile = await this.studentProfileRepository.findOne({
          where: { userId: savedUser.id },
        });

        if (existingProfile) {
          console.log('Found existing student profile:', existingProfile);

          // Update the existing profile with new data
          const studentProfile = student.toStudentProfile();

          // Preserve the ID and userId
          const profileId = existingProfile.id;
          const userId = existingProfile.userId;

          // Merge the profiles
          Object.assign(existingProfile, studentProfile);

          // Restore the ID and userId
          existingProfile.id = profileId;
          existingProfile.userId = userId;

          console.log('Updated student profile to save:', existingProfile);
          const savedProfile =
            await this.studentProfileRepository.save(existingProfile);
          console.log('Saved student profile:', savedProfile);

          return Student.fromEntities(savedUser, savedProfile);
        } else {
          console.log('No existing student profile found, creating new one');

          // Create a new profile
          const studentProfile = student.toStudentProfile();
          studentProfile.userId = savedUser.id;

          console.log('New student profile to save:', studentProfile);
          const savedProfile =
            await this.studentProfileRepository.save(studentProfile);
          console.log('Saved new student profile:', savedProfile);

          return Student.fromEntities(
            savedUser,
            savedProfile as StudentProfile,
          );
        }
      } catch (profileError) {
        console.error('Error saving student profile:', profileError);

        // Return a student with just the user data if profile saving fails
        return new Student({
          ...savedUser,
          parent: null,
          class: null,
          etablissement: null,
        });
      }
    } catch (error) {
      console.error('Error saving student:', error);
      throw new Error(`Failed to save student: ${error.message}`);
    }
  }

  // Parent methods
  async findParentById(id: string): Promise<Parent | null> {
    const user = await this.userRepository.findOne({
      where: { id, role: Role.PARENT },
    });

    if (!user) return null;

    const profile = await this.parentProfileRepository.findOne({
      where: { userId: id },
      relations: ['students'],
    });

    if (!profile) return null;

    return Parent.fromEntities(user, profile);
  }

  async saveParent(parent: Parent): Promise<Parent> {
    try {
      console.log('Saving parent:', { ...parent, password: '[REDACTED]' });

      // Save the user entity first
      const userEntity = parent.toUserEntity();
      const savedUser = await this.userRepository.save(userEntity);

      // Check if there's already a profile for this user
      const existingProfile = await this.parentProfileRepository.findOne({
        where: { userId: savedUser.id },
      });

      if (existingProfile) {
        console.log('Found existing parent profile:', existingProfile);

        // Update the existing profile
        const parentProfile = parent.toParentProfile();

        // Preserve the ID and userId
        const profileId = existingProfile.id;
        const userId = existingProfile.userId;

        // Merge the profiles
        Object.assign(existingProfile, parentProfile);

        // Restore the ID and userId
        existingProfile.id = profileId;
        existingProfile.userId = userId;

        console.log('Updated parent profile to save:', existingProfile);
        const savedProfile =
          await this.parentProfileRepository.save(existingProfile);
        console.log('Saved parent profile:', savedProfile);

        return Parent.fromEntities(savedUser, savedProfile as ParentProfile);
      } else {
        console.log('No existing parent profile found, creating new one');

        // Create a new profile
        const parentProfile = parent.toParentProfile();
        parentProfile.userId = savedUser.id;

        console.log('New parent profile to save:', parentProfile);
        const savedProfile =
          await this.parentProfileRepository.save(parentProfile);
        console.log('Saved new parent profile:', savedProfile);

        return Parent.fromEntities(savedUser, savedProfile as ParentProfile);
      }
    } catch (error) {
      console.error('Error saving parent:', error);
      throw new Error(`Failed to save parent: ${error.message}`);
    }
  }

  // Admin methods
  async findAdminById(id: string): Promise<Admin | null> {
    const user = await this.userRepository.findOne({
      where: { id, role: Role.ADMIN },
    });

    if (!user) return null;

    const profile = await this.adminProfileRepository.findOne({
      where: { userId: id },
      relations: ['etablissement'],
    });

    if (!profile) return null;

    return Admin.fromEntities(user, profile);
  }

  async saveAdmin(admin: Admin): Promise<Admin> {
    try {
      console.log('Saving admin:', { ...admin, password: '[REDACTED]' });

      // Save the user entity first
      const userEntity = admin.toUserEntity();
      const savedUser = await this.userRepository.save(userEntity);

      // Check if there's already a profile for this user
      const existingProfile = await this.adminProfileRepository.findOne({
        where: { userId: savedUser.id },
      });

      if (existingProfile) {
        console.log('Found existing admin profile:', existingProfile);

        // Update the existing profile
        const adminProfile = admin.toAdminProfile();

        // Preserve the ID and userId
        const profileId = existingProfile.id;
        const userId = existingProfile.userId;

        // Merge the profiles
        Object.assign(existingProfile, adminProfile);

        // Restore the ID and userId
        existingProfile.id = profileId;
        existingProfile.userId = userId;

        console.log('Updated admin profile to save:', existingProfile);
        const savedProfile =
          await this.adminProfileRepository.save(existingProfile);
        console.log('Saved admin profile:', savedProfile);

        return Admin.fromEntities(savedUser, savedProfile as AdminProfile);
      } else {
        console.log('No existing admin profile found, creating new one');

        // Create a new profile
        const adminProfile = admin.toAdminProfile();
        adminProfile.userId = savedUser.id;

        console.log('New admin profile to save:', adminProfile);
        const savedProfile =
          await this.adminProfileRepository.save(adminProfile);
        console.log('Saved new admin profile:', savedProfile);

        return Admin.fromEntities(savedUser, savedProfile as AdminProfile);
      }
    } catch (error) {
      console.error('Error saving admin:', error);
      throw new Error(`Failed to save admin: ${error.message}`);
    }
  }

  // SuperAdmin methods
  async findSuperAdminById(id: string): Promise<SuperAdmin | null> {
    try {
      // Use raw query to get the user
      const users = await this.userRepository.manager.query(
        `SELECT * FROM "user" WHERE id = $1 AND role = $2`,
        [id, Role.SUPER_ADMIN],
      );

      if (!users || users.length === 0) return null;
      const user = users[0];

      // Use raw query to get the profile
      const profiles = await this.userRepository.manager.query(
        `SELECT * FROM "super_admin_profile" WHERE "userId" = $1`,
        [id],
      );

      if (!profiles || profiles.length === 0) return null;
      const profile = profiles[0];

      // Get etablissements for this profile
      const etablissements = await this.userRepository.manager.query(
        `SELECT * FROM "etablissement" WHERE "superAdminProfileId" = $1`,
        [profile.id],
      );

      // Create a user entity
      const userEntity = new UserEntity();
      Object.assign(userEntity, user);

      // Create a profile entity
      const profileEntity = new SuperAdminProfile();
      Object.assign(profileEntity, profile);
      profileEntity.etablissements = etablissements || [];

      return SuperAdmin.fromEntities(userEntity, profileEntity);
    } catch (error) {
      console.error('Error in findSuperAdminById:', error);
      return null;
    }
  }

  async saveSuperAdmin(superAdmin: SuperAdmin): Promise<SuperAdmin> {
    try {
      // Save the user entity first
      const userEntity = superAdmin.toUserEntity();
      const savedUser = await this.userRepository.save(userEntity);

      // Check if a profile already exists for this user
      const existingProfile = await this.superAdminProfileRepository.findOne({
        where: { userId: savedUser.id },
      });

      // Create or update the profile
      const superAdminProfile = superAdmin.toSuperAdminProfile();
      superAdminProfile.userId = savedUser.id;

      let savedProfile: SuperAdminProfile;

      if (existingProfile) {
        // Update existing profile
        const profileId = existingProfile.id;
        Object.assign(existingProfile, superAdminProfile);
        existingProfile.id = profileId; // Ensure we don't change the ID
        savedProfile =
          await this.superAdminProfileRepository.save(existingProfile);
      } else {
        // Create new profile
        savedProfile =
          await this.superAdminProfileRepository.save(superAdminProfile);
      }

      // Return the combined entity
      return SuperAdmin.fromEntities(savedUser, savedProfile);
    } catch (error) {
      console.error('Error saving SuperAdmin:', error);
      throw new Error(`Failed to save SuperAdmin: ${error.message}`);
    }
  }

  // JeridSchoolAdmin methods
  async findJeridSchoolAdminById(id: string): Promise<JeridSchoolAdmin | null> {
    const user = await this.userRepository.findOne({
      where: { id, role: Role.JERID_SCHOOL_ADMIN },
    });

    if (!user) return null;

    const profile = await this.jeridSchoolAdminProfileRepository.findOne({
      where: { userId: id },
    });

    if (!profile) return null;

    return JeridSchoolAdmin.fromEntities(user, profile);
  }

  async saveJeridSchoolAdmin(
    jeridSchoolAdmin: JeridSchoolAdmin,
  ): Promise<JeridSchoolAdmin> {
    const userEntity = jeridSchoolAdmin.toUserEntity();
    const savedUser = await this.userRepository.save(userEntity);

    const jeridSchoolAdminProfile =
      jeridSchoolAdmin.toJeridSchoolAdminProfile();
    jeridSchoolAdminProfile.userId = savedUser.id;
    const savedProfile = await this.jeridSchoolAdminProfileRepository.save(
      jeridSchoolAdminProfile,
    );

    return JeridSchoolAdmin.fromEntities(
      savedUser,
      savedProfile as JeridSchoolAdminProfile,
    );
  }

  // Find users by role and etablissement
  async findUsersByRoleAndEtablissement(
    role: Role,
    etablissementId: string,
  ): Promise<UserEntity[]> {
    return this.userRepository.find({
      where: { role, etablissementId },
    });
  }

  // Find all users by role
  async findUsersByRole(role: Role): Promise<UserEntity[]> {
    return this.userRepository.find({
      where: { role },
    });
  }
}
