import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { Student } from './entities/student.entity';
import { Parent } from '../parent/entities/parent.entity';
import { ParentProfile } from '../parent/entities/parent-profile.entity';
import { StudentProfile } from './entities/student-profile.entity';
import { Class } from '../../academic/class/entities/class.entity';
import * as bcrypt from 'bcrypt';
import { ResendService } from '@/mailgun/resend.service';
import {
  checkUniqueField,
  checkPasswordStrength,
  checkBirthdayMinimumAge,
} from '@/common/validation/entity-validation.utils';
import { Role } from '@/auth/enums/role.enum';
import { isUUID } from 'class-validator';
import { Etablissement } from '@/modules/etablissement/entities/etablissement.entity';
import { DashboardService } from '@/modules/dashboard/dashboard.service';
import {
  ActivityType,
  ActionType,
} from '@/modules/dashboard/entities/activity-log.entity';
import { UserEntity } from '@/gloabal/UserEntity';
import { UserRepository } from '@/gloabal/user.repository';

@Injectable()
export class StudentService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(StudentProfile)
    private readonly studentProfileRepository: Repository<StudentProfile>,
    @InjectRepository(ParentProfile)
    private readonly parentProfileRepository: Repository<ParentProfile>,
    @InjectRepository(Parent)
    private readonly parentRepository: Repository<Parent>,
    @InjectRepository(Class)
    private readonly classRepository: Repository<Class>,
    @InjectRepository(Etablissement)
    private readonly etablissementRepository: Repository<Etablissement>,
    private readonly resendService: ResendService,
    private readonly dashboardService: DashboardService,
    private readonly userRepositoryService: UserRepository,
  ) {}

  async create(createStudentDto: CreateStudentDto): Promise<Student> {
    try {
      // Unique email
      await checkUniqueField(
        this.userRepository,
        'email',
        createStudentDto.email,
        'User',
      );

      // Unique CIN
      await checkUniqueField(
        this.userRepository,
        'cin',
        createStudentDto.cin,
        'User',
      );

      // Password strength
      checkPasswordStrength(createStudentDto.password);

      // Minimum age (birthday)
      checkBirthdayMinimumAge(createStudentDto.birthday);

      const hashedPassword = await bcrypt.hash(createStudentDto.password, 10);
      const originalPassword = createStudentDto.password;
      createStudentDto.password = hashedPassword;

      // Handle both parent and parentId fields
      const parentId = createStudentDto.parentId || createStudentDto.parent;
      // Handle both class and classId fields
      const classId = createStudentDto.classId || createStudentDto.class;

      // Log for debugging
      console.log('Creating student with:', {
        parentId,
        classId,
        etablissementId: createStudentDto.etablissementId,
      });

      let parent = null;
      let classEntity = null;

      if (parentId) {
        try {
          // First, find the parent profile
          const parentProfile = await this.parentRepository.manager.findOne(
            ParentProfile,
            {
              where: { userId: parentId },
              relations: { students: true },
            },
          );

          if (!parentProfile) {
            // Try to find the user entity
            const parentUser = await this.userRepository.findOne({
              where: { id: parentId, role: Role.PARENT },
            });

            if (!parentUser) {
              throw new NotFoundException(
                `Parent with ID ${parentId} not found`,
              );
            }

            // Create a new parent profile if it doesn't exist
            const newParentProfile = new ParentProfile();
            newParentProfile.userId = parentId;
            newParentProfile.students = [];

            // Create a parent wrapper
            parent = new Parent({
              ...parentUser,
              students: [],
            });
          } else {
            // Find the parent user
            const parentUser = await this.userRepository.findOne({
              where: { id: parentId, role: Role.PARENT },
            });

            if (!parentUser) {
              throw new NotFoundException(
                `Parent user with ID ${parentId} not found`,
              );
            }

            // Create a parent wrapper
            parent = new Parent({
              ...parentUser,
              students: parentProfile.students || [],
            });
          }
        } catch (error) {
          console.error(`Error finding parent: ${error.message}`, error.stack);
          throw new BadRequestException(
            `Failed to find parent: ${error.message}`,
          );
        }
      }

      if (classId) {
        classEntity = await this.classRepository.findOne({
          where: { id: classId },
          relations: ['studentProfiles'],
        });

        if (!classEntity) {
          throw new NotFoundException(`Class with ID ${classId} not found`);
        }
        // Initialize studentProfiles if it doesn't exist
        classEntity.studentProfiles = classEntity.studentProfiles || [];
      }

      // Create student object with available data
      const studentData: any = { ...createStudentDto };

      // Only set parent and class if they exist
      if (parent) {
        studentData.parent = parent;
      }

      if (classEntity) {
        studentData.class = classEntity;
      }

      // Find the etablissement if etablissementId is provided
      if (createStudentDto.etablissementId) {
        const etablissement = await this.etablissementRepository.findOne({
          where: { id: createStudentDto.etablissementId },
        });

        if (!etablissement) {
          throw new NotFoundException(
            `Etablissement with ID ${createStudentDto.etablissementId} not found`,
          );
        }

        studentData.etablissement = etablissement;
        studentData.etablissementId = createStudentDto.etablissementId;
      }

      // Set the role before creating the student
      if (!studentData.role || studentData.role !== Role.STUDENT) {
        studentData.role = Role.STUDENT;
      }

      // Create a new Student instance with the DTO data
      const student = new Student(studentData);

      // Log the student object before saving
      console.log('Student object before saving:', {
        ...student,
        password: '[REDACTED]',
      });

      // Save the student using the UserRepository service
      const savedStudent =
        await this.userRepositoryService.saveStudent(student);

      // If parent exists, ensure parent profile exists first
      let parentProfile = null;
      if (parent) {
        parentProfile = await this.parentRepository.manager.findOne(
          ParentProfile,
          {
            where: { userId: parent.id },
            relations: { students: true },
          },
        );

        if (!parentProfile) {
          // Create parent profile if it doesn't exist
          parentProfile = new ParentProfile();
          parentProfile.userId = parent.id;
          parentProfile.students = [];
          parentProfile = await this.parentRepository.manager.save(
            ParentProfile,
            parentProfile,
          );
        }
      }

      // Create the student profile and set up relationships
      let studentProfile = await this.studentProfileRepository.findOne({
        where: { userId: savedStudent.id },
      });

      if (!studentProfile) {
        studentProfile = new StudentProfile({
          userId: savedStudent.id,
          etablissementId: savedStudent.etablissementId,
          gradeLevel: createStudentDto.gradeLevel,
          enrolledDate: createStudentDto.enrolledDate,
          isPaid: createStudentDto.isPaid || false,
          classId: classEntity ? classEntity.id : null,
        });
      } else {
        if (classEntity) {
          studentProfile.classId = classEntity.id;
        }
      }

      // Save the student profile first
      studentProfile = await this.studentProfileRepository.save(studentProfile);

      // Now that both profiles exist, we can establish the relationship
      if (parentProfile) {
        // Update student profile with parent
        studentProfile.parent = parentProfile;
        await this.studentProfileRepository.save(studentProfile);

        // Update parent profile with student
        if (!parentProfile.students.some((s) => s.id === studentProfile.id)) {
          parentProfile.students.push(studentProfile);
          await this.parentRepository.manager.save(
            ParentProfile,
            parentProfile,
          );
        }
      }

      // If class exists, update class relationships
      if (classEntity) {
        classEntity.studentProfiles = classEntity.studentProfiles || [];
        if (
          !classEntity.studentProfiles.some((s) => s.id === studentProfile.id)
        ) {
          classEntity.studentProfiles.push(studentProfile);
          await this.classRepository.save(classEntity);
        }
      }

      try {
        await this.resendService.sendAccessCredentials(savedStudent.email, {
          firstname: savedStudent.firstname,
          lastname: savedStudent.lastname,
          email: savedStudent.email,
          password: originalPassword,
          role: 'Student',
        });
      } catch (emailError) {
        console.error('Failed to send credentials email:', emailError);
      }

      // Log the activity in the dashboard
      try {
        await this.dashboardService.logActivity(
          ActivityType.STUDENT,
          ActionType.CREATE,
          savedStudent.id,
          `${savedStudent.firstname} ${savedStudent.lastname}`,
          `New student added${classEntity ? ` to class ${classEntity.name}` : ''}`,
          createStudentDto.createdBy,
          'Admin User',
          'Admin',
          savedStudent.etablissementId,
        );
      } catch (activityError) {
        console.error(
          'Failed to log student creation activity:',
          activityError,
        );
      }

      // Return the complete student with relationships
      return this.findOne(savedStudent.id);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      // If it's a FieldValidationException, pass it through directly
      if (
        error.response &&
        error.response.message &&
        Array.isArray(error.response.message)
      ) {
        throw error; // Pass through the original field validation exception
      }

      throw new BadRequestException(
        `Failed to create student: ${error.message}`,
      );
    }
  }

  async findAll(etablissementId?: string): Promise<Student[]> {
    try {
      console.log(
        `Finding all students with etablissementId: ${etablissementId || 'none'}`,
      );

      // Get all users with Student role
      const queryOptions: any = {
        where: { role: Role.STUDENT },
      };

      // If etablissementId is provided, filter by it
      if (etablissementId) {
        queryOptions.where.etablissementId = etablissementId;
      }

      const users = await this.userRepository.find(queryOptions);
      console.log(`Found ${users.length} student users`);

      // Get all Student profiles
      const profileOptions: any = {};
      if (etablissementId) {
        profileOptions.where = { etablissementId };
      }

      const profiles = await this.studentProfileRepository.find({
        ...profileOptions,
        relations: ['parent', 'class', 'etablissement'],
      });
      console.log(`Found ${profiles.length} student profiles`);

      // Map users to Student instances
      const students = users.map((user) => {
        const profile = profiles.find((p) => p.userId === user.id);
        if (!profile) {
          // Create a minimal profile if none exists
          return new Student({
            ...user,
            parent: null,
            class: null,
            etablissement: null,
          });
        }
        return Student.fromEntities(user, profile);
      });

      return students;
    } catch (error) {
      console.error(`Error in findAll students: ${error.message}`, error.stack);
      // Return empty array instead of throwing an error
      return [];
    }
  }

  // Updated findOne with UUID validation
  async findOne(id: string): Promise<Student> {
    try {
      console.log(`Finding student with ID: ${id}`);

      if (!isUUID(id)) {
        throw new BadRequestException(`Invalid UUID: ${id}`);
      }

      // Find the user by ID and role
      const user = await this.userRepository.findOne({
        where: { id, role: Role.STUDENT },
      });

      if (!user) {
        throw new NotFoundException(`Student with ID ${id} not found`);
      }

      console.log(`Found user with ID: ${id}`, user);

      try {
        // Find the student profile
        const profile = await this.studentProfileRepository.findOne({
          where: { userId: id },
          relations: { parent: true, class: true, etablissement: true },
        });

        console.log(
          `Found student profile for user ID: ${id}`,
          profile || 'No profile found',
        );

        if (!profile) {
          // Create a new student profile if it doesn't exist
          console.log(`Creating new student profile for user ID: ${id}`);
          const newProfile = new StudentProfile();
          newProfile.userId = id;
          newProfile.etablissementId = user.etablissementId;

          // Save the new profile
          const savedProfile =
            await this.studentProfileRepository.save(newProfile);
          console.log(
            `Created new student profile for user ID: ${id}`,
            savedProfile,
          );

          // Return a minimal Student instance with the new profile
          return new Student({
            ...user,
            parent: null,
            class: null,
            etablissement: null,
          });
        }

        // Create a Student instance from the user and profile
        return Student.fromEntities(user, profile);
      } catch (profileError) {
        console.error(
          `Error finding student profile: ${profileError.message}`,
          profileError.stack,
        );

        // Return a minimal Student instance if there's an error with the profile
        return new Student({
          ...user,
          parent: null,
          class: null,
          etablissement: null,
        });
      }
    } catch (error) {
      console.error(`Error finding student: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException(`Failed to find student: ${error.message}`);
    }
  }

  async findOneWithParent(id: string): Promise<Student | undefined> {
    // Find the user by ID and role
    const user = await this.userRepository.findOne({
      where: { id, role: Role.STUDENT },
    });

    if (!user) {
      return undefined;
    }

    // Find the student profile
    const profile = await this.studentProfileRepository.findOne({
      where: { userId: id },
      relations: { parent: true, etablissement: true },
    });

    if (!profile) {
      // Return a minimal Student instance if no profile exists
      return new Student({
        ...user,
        parent: null,
        etablissement: null,
      });
    }

    // Create a Student instance from the user and profile
    return Student.fromEntities(user, profile);
  }

  async update(
    id: string,
    updateStudentDto: UpdateStudentDto,
  ): Promise<Student> {
    try {
      console.log(`Updating student with ID: ${id}`, updateStudentDto);
      const existingStudent = await this.findOne(id);

      // Separate user fields from profile fields
      const userFields: Partial<UserEntity> = {};
      const profileFields: Partial<StudentProfile> = {};

      // Sort fields into appropriate objects
      for (const [key, value] of Object.entries(updateStudentDto)) {
        if (value !== undefined) {
          if (['gradeLevel', 'enrolledDate', 'isPaid'].includes(key)) {
            profileFields[key] = value;
          } else if (
            !['parent', 'class', 'parentId', 'classId'].includes(key)
          ) {
            userFields[key] = value;
          }
        }
      }

      // Handle parent relationship if parentId is provided
      if (updateStudentDto.parentId) {
        try {
          // First find the parent user
          const parentUser = await this.userRepository.findOne({
            where: { id: updateStudentDto.parentId, role: Role.PARENT },
          });

          if (!parentUser) {
            throw new NotFoundException(
              `Parent with ID ${updateStudentDto.parentId} not found`,
            );
          }

          // Find or create parent profile
          let parentProfile = await this.parentRepository.manager.findOne(
            ParentProfile,
            {
              where: { userId: updateStudentDto.parentId },
              relations: { students: true },
            },
          );

          if (!parentProfile) {
            // Create parent profile if it doesn't exist
            parentProfile = new ParentProfile();
            parentProfile.userId = parentUser.id;
            parentProfile.students = [];
            parentProfile = await this.parentRepository.manager.save(
              ParentProfile,
              parentProfile,
            );
          }

          // Find or create student profile
          let studentProfile = await this.studentProfileRepository.findOne({
            where: { userId: existingStudent.id },
            relations: ['parent'],
          });

          if (!studentProfile) {
            studentProfile = new StudentProfile({
              userId: existingStudent.id,
              etablissementId: existingStudent.etablissementId,
              ...profileFields,
            });
          } else {
            Object.assign(studentProfile, profileFields);
          }

          // Update the student profile with the new parent
          studentProfile.parent = parentProfile;
          await this.studentProfileRepository.save(studentProfile);

          // Update parent's students array if needed
          if (!parentProfile.students.some((s) => s.id === studentProfile.id)) {
            parentProfile.students.push(studentProfile);
            await this.parentRepository.manager.save(
              ParentProfile,
              parentProfile,
            );
          }
        } catch (error) {
          console.error(
            `Error updating parent-student relationship: ${error.message}`,
            error.stack,
          );
          throw new BadRequestException(
            `Failed to update parent-student relationship: ${error.message}`,
          );
        }
      }

      // Handle class relationship if classId is provided
      if (updateStudentDto.classId) {
        const classEntity = await this.classRepository.findOne({
          where: { id: updateStudentDto.classId },
          relations: ['studentProfiles'],
        });

        if (!classEntity) {
          throw new NotFoundException(
            `Class with ID ${updateStudentDto.classId} not found`,
          );
        }

        // Find or create student profile
        let studentProfile = await this.studentProfileRepository.findOne({
          where: { userId: existingStudent.id },
        });

        if (!studentProfile) {
          studentProfile = new StudentProfile({
            userId: existingStudent.id,
            etablissementId: existingStudent.etablissementId,
            classId: classEntity.id,
            ...profileFields,
          });
        } else {
          Object.assign(studentProfile, profileFields);
          studentProfile.classId = classEntity.id;
        }

        await this.studentProfileRepository.save(studentProfile);

        // Update class's students array if needed
        classEntity.studentProfiles = classEntity.studentProfiles || [];
        if (
          !classEntity.studentProfiles.some((s) => s.id === studentProfile.id)
        ) {
          classEntity.studentProfiles.push(studentProfile);
          await this.classRepository.save(classEntity);
        }
      }

      // Handle etablissement update if provided
      if (updateStudentDto.etablissementId) {
        const etablissement = await this.etablissementRepository.findOne({
          where: { id: updateStudentDto.etablissementId },
        });

        if (!etablissement) {
          throw new NotFoundException(
            `Etablissement with ID ${updateStudentDto.etablissementId} not found`,
          );
        }

        // Update student profile's etablissementId
        let studentProfile = await this.studentProfileRepository.findOne({
          where: { userId: existingStudent.id },
        });

        if (!studentProfile) {
          studentProfile = new StudentProfile({
            userId: existingStudent.id,
            etablissementId: updateStudentDto.etablissementId,
            ...profileFields,
          });
        } else {
          Object.assign(studentProfile, profileFields);
          studentProfile.etablissementId = updateStudentDto.etablissementId;
        }

        await this.studentProfileRepository.save(studentProfile);
        userFields.etablissementId = updateStudentDto.etablissementId;
      }

      // Handle other basic field updates
      if (userFields.email && userFields.email !== existingStudent.email) {
        await checkUniqueField(
          this.userRepository,
          'email',
          userFields.email,
          'User',
          id,
        );
      }
      if (userFields.cin && userFields.cin !== existingStudent.cin) {
        await checkUniqueField(
          this.userRepository,
          'cin',
          userFields.cin,
          'User',
          id,
        );
      }
      if (userFields.password) {
        checkPasswordStrength(userFields.password);
        userFields.password = await bcrypt.hash(userFields.password, 10);
      }
      if (userFields.birthday) {
        checkBirthdayMinimumAge(userFields.birthday);
      }

      // Update the user entity if there are user fields to update
      if (Object.keys(userFields).length > 0) {
        await this.userRepository.update(id, userFields);
      }

      // Update or create student profile if there are profile fields to update
      if (
        Object.keys(profileFields).length > 0 &&
        !updateStudentDto.parentId &&
        !updateStudentDto.classId &&
        !updateStudentDto.etablissementId
      ) {
        let studentProfile = await this.studentProfileRepository.findOne({
          where: { userId: existingStudent.id },
        });

        if (!studentProfile) {
          studentProfile = new StudentProfile({
            userId: existingStudent.id,
            etablissementId: existingStudent.etablissementId,
            ...profileFields,
          });
        } else {
          Object.assign(studentProfile, profileFields);
        }

        await this.studentProfileRepository.save(studentProfile);
      }

      // Get the updated student
      const updatedStudent = await this.findOne(id);

      // Log the activity
      try {
        await this.dashboardService.logActivity(
          ActivityType.STUDENT,
          ActionType.UPDATE,
          updatedStudent.id,
          `${updatedStudent.firstname} ${updatedStudent.lastname}`,
          `Student information updated`,
          updateStudentDto.updatedBy || 'system',
          'User',
          'Admin',
          updatedStudent.etablissementId,
        );
      } catch (activityError) {
        console.error('Failed to log student update activity:', activityError);
      }

      // Return the complete updated student with all relationships
      return updatedStudent;
    } catch (error) {
      console.error(`Error updating student: ${error.message}`, error.stack);
      throw new BadRequestException(
        `Failed to update student: ${error.message}`,
      );
    }
  }

  async remove(
    id: string,
    performedById?: string,
    performedByName?: string,
    performedByRole?: string,
  ): Promise<void> {
    const student = await this.findOne(id);
    const studentName = `${student.firstname} ${student.lastname}`;
    const etablissementId = student.etablissementId;

    // Use a transaction to handle the deletion
    const queryRunner =
      this.userRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // First, delete the student profile
      await queryRunner.manager.delete('student_profile', { userId: id });

      // Then, update the user to remove the etablissementId
      await queryRunner.manager.update(UserEntity, id, {
        etablissementId: null,
      });

      // Finally, delete the user
      const deleteResult = await queryRunner.manager.delete(UserEntity, id);

      if (deleteResult.affected === 0) {
        throw new BadRequestException(`Failed to delete student with ID ${id}`);
      }

      await queryRunner.commitTransaction();
      console.log('Student deleted successfully');

      // Log the activity in the dashboard
      try {
        await this.dashboardService.logActivity(
          ActivityType.STUDENT,
          ActionType.DELETE,
          id,
          studentName,
          `Student deleted from the system`,
          performedById || 'system',
          performedByName || 'Admin User',
          performedByRole || 'Admin',
          etablissementId,
        );
      } catch (activityError) {
        console.error(
          'Failed to log student deletion activity:',
          activityError,
        );
        // Don't throw the error, as the student was successfully deleted
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('Transaction failed:', error);

      // Try a direct SQL approach as a last resort
      try {
        // First, delete the student profile
        await this.userRepository.query(
          `DELETE FROM "student_profile" WHERE "userId" = $1`,
          [id],
        );

        // Then, set the etablissementId to null
        await this.userRepository.query(
          `UPDATE "user" SET "etablissementId" = NULL WHERE id = $1`,
          [id],
        );

        // Finally, delete the user
        await this.userRepository.query(`DELETE FROM "user" WHERE id = $1`, [
          id,
        ]);

        console.log('Student deleted via direct SQL');
      } catch (sqlError) {
        console.error('SQL delete failed:', sqlError);
        throw new BadRequestException(
          `Failed to delete student: ${sqlError.message}`,
        );
      }
    } finally {
      await queryRunner.release();
    }
  }

  async findByEmail(email: string): Promise<Student> {
    try {
      // Find the user by email and role
      const user = await this.userRepository.findOne({
        where: { email, role: Role.STUDENT },
      });

      if (!user) {
        return null;
      }

      // Find the student profile
      const profile = await this.studentProfileRepository.findOne({
        where: { userId: user.id },
        relations: { parent: true, class: true, etablissement: true },
      });

      if (!profile) {
        // Return a minimal Student instance if no profile exists
        return new Student({
          ...user,
          parent: null,
          class: null,
          etablissement: null,
        });
      }

      // Create a Student instance from the user and profile
      return Student.fromEntities(user, profile);
    } catch (error) {
      console.error(`Error finding student by email: ${error.message}`);
      throw new Error(`Failed to find student by email: ${error.message}`);
    }
  }

  async searchByName(
    term: string,
    etablissementId?: string,
  ): Promise<Student[]> {
    try {
      console.log(
        `Searching for students with term: ${term} and etablissementId: ${etablissementId || 'none'}`,
      );

      // Create a query to search for users with STUDENT role
      const query = this.userRepository
        .createQueryBuilder('user')
        .where('user.role = :role', { role: Role.STUDENT })
        .andWhere(
          '(LOWER(user.firstname) LIKE LOWER(:term) OR LOWER(user.lastname) LIKE LOWER(:term))',
          { term: `%${term}%` },
        )
        .select([
          'user.id',
          'user.firstname',
          'user.lastname',
          'user.email',
          'user.avatar',
          'user.etablissementId',
          'user.role',
        ]);

      // Filter by establishment if provided
      if (etablissementId) {
        query.andWhere('user.etablissementId = :etablissementId', {
          etablissementId,
        });
      }

      // Get the users
      const users = await query.limit(10).getMany();
      console.log(
        `Found ${users.length} student users matching the search criteria`,
      );

      // Map users to Student instances with minimal information
      // This avoids the issue with the missing etablissementId column in the class table
      return users.map((user) => {
        // Create a minimal Student instance
        return new Student({
          ...user,
          parent: null,
          class: null,
          etablissement: null,
        });
      });
    } catch (error) {
      console.error(`Error in searchByName: ${error.message}`, error.stack);
      // Return empty array instead of throwing an error
      return [];
    }
  }

  /**
   * Counts the number of students in a specific establishment
   * @param etablissementId The ID of the establishment
   * @returns The count of students
   */
  async countByEtablissement(etablissementId: string): Promise<number> {
    return this.userRepository.count({
      where: {
        role: Role.STUDENT,
        etablissementId,
      },
    });
  }
}
