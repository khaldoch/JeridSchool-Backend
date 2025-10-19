import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Not } from 'typeorm';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { UpdateTeacherDto } from './dto/update-teacher.dto';
import { Teacher } from './entities/teacher.entity';
import { TeacherProfile } from './entities/teacher-profile.entity';
import { Subject } from 'src/modules/academic/subject/entities/subject.entity';
import { Etablissement } from 'src/modules/etablissement/entities/etablissement.entity';
import * as bcrypt from 'bcrypt';
import { ResendService } from 'src/mailgun/resend.service';
import { UserEntity } from '../../../gloabal/UserEntity';
import { UserRepository } from '../../../gloabal/user.repository';
import { Role } from '../../../auth/enums/role.enum';

/**
 * @service TeacherService
 * @description Service responsible for managing teacher-related operations in the system
 * This service handles all teacher-related business logic including:
 * - Teacher creation and validation
 * - Teacher information retrieval
 * - Teacher updates
 * - Teacher deletion
 * - Management of teacher-subject relationships
 * - Management of teacher-establishment relationships
 */
@Injectable()
export class TeacherService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(TeacherProfile)
    private readonly teacherProfileRepository: Repository<TeacherProfile>,
    @InjectRepository(Subject)
    private readonly subjectRepository: Repository<Subject>,
    @InjectRepository(Etablissement)
    private readonly etablissementRepository: Repository<Etablissement>,
    private readonly resendService: ResendService,
    private readonly userRepositoryService: UserRepository,
  ) {}

  /**
   * Creates a new teacher in the system
   *
   * @param {CreateTeacherDto} createTeacherDto - The data transfer object containing teacher information
   * @returns {Promise<Teacher>} The newly created teacher entity
   * @throws {BadRequestException} When subject IDs are invalid or missing
   * @throws {BadRequestException} When establishment ID is invalid or missing
   * @throws {Error} When database operation fails
   */
  async create(createTeacherDto: CreateTeacherDto): Promise<Teacher> {
    // Use a transaction to ensure atomicity
    const queryRunner =
      this.userRepository.manager.connection.createQueryRunner();
    let transactionStarted = false;

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      transactionStarted = true;

      // Check if a user with the same email already exists
      const existingUser = await queryRunner.manager.findOne(UserEntity, {
        where: { email: createTeacherDto.email },
      });

      if (existingUser) {
        throw new BadRequestException('A user with this email already exists');
      }

      // Store original password for email
      const originalPassword = createTeacherDto.password;

      // Hash the password
      const hashedPassword = await bcrypt.hash(createTeacherDto.password, 10);
      createTeacherDto.password = hashedPassword;

      // Normalize gender to uppercase
      if (createTeacherDto.gender) {
        createTeacherDto.gender = createTeacherDto.gender.toUpperCase();
      }

      // Create a new Teacher instance with the DTO data
      const teacher = new Teacher({
        ...createTeacherDto,
        role: Role.TEACHER,
      });

      // Populate createdBy and updatedBy if not provided
      teacher.createdBy = createTeacherDto.createdBy || 'system';
      teacher.updatedBy = createTeacherDto.updatedBy || 'system';

      // If subjectIds are provided and not empty, fetch and assign the subjects
      if (
        createTeacherDto.subjectIds &&
        createTeacherDto.subjectIds.length > 0
      ) {
        const subjects = await queryRunner.manager.find(Subject, {
          where: { id: In(createTeacherDto.subjectIds) },
        });

        if (subjects.length === 0) {
          throw new BadRequestException(
            'No subjects found with the provided IDs',
          );
        }

        teacher.subjects = subjects;
      } else {
        // Initialize with empty subjects array
        teacher.subjects = [];
      }

      // Fetch and assign the etablissement if provided
      if (createTeacherDto.establishmentId) {
        const etablissement = await queryRunner.manager.findOne(Etablissement, {
          where: { id: createTeacherDto.establishmentId },
        });

        if (!etablissement) {
          throw new BadRequestException(
            'Etablissement not found with the provided ID',
          );
        }

        teacher.etablissement = etablissement;
        teacher.etablissementId = createTeacherDto.establishmentId;
      }

      // Save the teacher using the UserRepository service, but with the transaction manager
      // We'll need to call the repository methods manually to ensure everything is in the transaction
      // Save the user entity first
      const userEntity = teacher.toUserEntity();
      const savedUser = await queryRunner.manager.save(UserEntity, userEntity);

      // Create a new profile
      const teacherProfile = teacher.toTeacherProfile();
      teacherProfile.userId = savedUser.id;
      const savedProfile = await queryRunner.manager.save(
        TeacherProfile,
        teacherProfile,
      );

      // Commit the transaction before sending email
      await queryRunner.commitTransaction();
      transactionStarted = false;

      // Send credentials email (not in transaction, so failure here does not affect DB)
      try {
        await this.resendService.sendAccessCredentials(savedUser.email, {
          firstname: savedUser.firstname,
          lastname: savedUser.lastname,
          email: savedUser.email,
          password: originalPassword,
          role: 'Teacher',
        });
      } catch (error) {
        console.error('Mailgun error:', error);
      }

      // Return the combined Teacher entity
      return Teacher.fromEntities(savedUser, savedProfile as TeacherProfile);
    } catch (error) {
      // Only roll back if the transaction was actually started
      if (transactionStarted) {
        await queryRunner.rollbackTransaction();
      }
      console.error('Error creating teacher:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(
        `Failed to create teacher: ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Retrieves all teachers from the system
   *
   * @returns {Promise<Teacher[]>} Array of teacher entities with their related subjects, lessons, and establishment
   * @throws {Error} When database operation fails
   */
  async findAll(etablissementId?: string): Promise<Teacher[]> {
    try {
      console.log(
        `Finding all teachers with etablissementId: ${etablissementId || 'none'}`,
      );

      // Get all users with Teacher role
      const queryOptions: any = {
        where: { role: Role.TEACHER },
      };

      // If etablissementId is provided, filter by it
      if (etablissementId) {
        queryOptions.where.etablissementId = etablissementId;
      }

      const users = await this.userRepository.find(queryOptions);
      console.log(`Found ${users.length} teacher users`);

      // Get all Teacher profiles with error handling for relations
      let profiles = [];
      try {
        const profileOptions: any = {};
        if (etablissementId) {
          profileOptions.where = { etablissementId };
        }

        // First try with all relations
        profiles = await this.teacherProfileRepository.find({
          ...profileOptions,
          relations: ['subjects', 'etablissement'],
        });
        console.log(`Found ${profiles.length} teacher profiles with relations`);
      } catch (profileError) {
        console.error(
          'Error fetching teacher profiles with relations:',
          profileError,
        );

        try {
          // If that fails, try without relations
          const profileOptions: any = {};
          if (etablissementId) {
            profileOptions.where = { etablissementId };
          }

          profiles = await this.teacherProfileRepository.find(profileOptions);
          console.log(
            `Found ${profiles.length} teacher profiles without relations`,
          );

          // For each profile, try to manually load subjects if possible
          for (const profile of profiles) {
            try {
              // Try to load subjects using raw SQL to avoid ORM issues
              const subjectsResult = await this.teacherProfileRepository.query(
                `
                SELECT s.* FROM subject s
                JOIN teacher_subjects ts ON s.id = ts.subject_id
                WHERE ts.teacher_id = $1
              `,
                [profile.id],
              );

              profile.subjects = subjectsResult || [];
            } catch (subjectsError) {
              console.error(
                `Error loading subjects for teacher ${profile.id}:`,
                subjectsError,
              );
              profile.subjects = [];
            }
          }
        } catch (fallbackError) {
          console.error(
            'Error fetching teacher profiles without relations:',
            fallbackError,
          );
          // If all else fails, continue with empty profiles array
          profiles = [];
        }
      }

      // Map users to Teacher instances
      const teachers = users.map((user) => {
        const profile = profiles.find((p) => p.userId === user.id);
        if (!profile) {
          // Create a minimal profile if none exists
          return new Teacher({
            ...user,
            subjects: [],
            etablissement: null,
          });
        }
        return Teacher.fromEntities(user, profile);
      });

      return teachers;
    } catch (error) {
      console.error('Error fetching teachers:', error);
      throw new Error('Failed to fetch teachers');
    }
  }

  /**
   * Retrieves a specific teacher by their ID
   *
   * @param {string} id - The unique identifier of the teacher
   * @returns {Promise<Teacher>} The teacher entity with their related subjects, lessons, and establishment
   * @throws {NotFoundException} When teacher with given ID is not found
   * @throws {Error} When database operation fails
   */
  async findOne(id: string, etablissementId?: string): Promise<Teacher> {
    try {
      console.log(
        `Finding teacher with ID: ${id}, etablissementId: ${etablissementId || 'none'}`,
      );

      // Build the where clause for the user
      const whereClause: any = { id, role: Role.TEACHER };

      // If etablissementId is provided, add it to the where clause
      if (etablissementId) {
        whereClause.etablissementId = etablissementId;
      }

      // Find the user
      const user = await this.userRepository.findOne({
        where: whereClause,
      });

      if (!user) {
        throw new NotFoundException(`Teacher with ID ${id} not found`);
      }

      // Find the teacher profile with error handling
      let profile = null;
      try {
        // First try with all relations
        profile = await this.teacherProfileRepository.findOne({
          where: { userId: id },
          relations: ['subjects', 'etablissement'],
        });
        console.log(
          `Found teacher profile with relations: ${profile ? 'yes' : 'no'}`,
        );
      } catch (profileError) {
        console.error(
          'Error fetching teacher profile with relations:',
          profileError,
        );

        try {
          // If that fails, try without relations
          profile = await this.teacherProfileRepository.findOne({
            where: { userId: id },
          });
          console.log(
            `Found teacher profile without relations: ${profile ? 'yes' : 'no'}`,
          );

          // If profile exists, try to manually load subjects
          if (profile) {
            try {
              // Try to load subjects using raw SQL to avoid ORM issues
              const subjectsResult = await this.teacherProfileRepository.query(
                `
                SELECT s.* FROM subject s
                JOIN teacher_subjects ts ON s.id = ts.subject_id
                WHERE ts.teacher_id = $1
              `,
                [profile.id],
              );

              profile.subjects = subjectsResult || [];
              console.log(
                `Loaded ${profile.subjects.length} subjects for teacher`,
              );
            } catch (subjectsError) {
              console.error(
                `Error loading subjects for teacher ${profile.id}:`,
                subjectsError,
              );
              profile.subjects = [];
            }
          }
        } catch (fallbackError) {
          console.error(
            'Error fetching teacher profile without relations:',
            fallbackError,
          );
          // Continue with null profile
        }
      }

      if (!profile) {
        // Return a minimal Teacher instance if no profile exists
        console.log('No profile found, returning minimal Teacher instance');
        return new Teacher({
          ...user,
          subjects: [],
          etablissement: null,
        });
      }

      // Create a Teacher instance from the user and profile
      return Teacher.fromEntities(user, profile);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error('Error fetching teacher:', error);
      throw new Error('Failed to fetch teacher');
    }
  }

  /**
   * Find teacher by email address
   * @param email Email address to search for
   * @returns Promise resolving to a Teacher entity or null if not found
   */
  async findByEmail(email: string): Promise<Teacher> {
    try {
      // Find the user by email and role
      const user = await this.userRepository.findOne({
        where: { email, role: Role.TEACHER },
      });

      if (!user) {
        return null;
      }

      // Find the teacher profile
      const profile = await this.teacherProfileRepository.findOne({
        where: { userId: user.id },
        relations: ['subjects', 'etablissement'],
      });

      if (!profile) {
        // Return a minimal Teacher instance if no profile exists
        return new Teacher({
          ...user,
          subjects: [],
          etablissement: null,
        });
      }

      // Create a Teacher instance from the user and profile
      return Teacher.fromEntities(user, profile);
    } catch (error) {
      console.error(`Error finding teacher by email: ${error.message}`);
      throw new Error(`Failed to find teacher by email: ${error.message}`);
    }
  }

  /**
   * Search for teachers by name
   * @param term Search term to match against first or last name
   * @param etablissementId Optional establishment ID to filter by
   * @returns Promise resolving to an array of matching Teacher entities
   */
  async searchByName(
    term: string,
    etablissementId?: string,
  ): Promise<Teacher[]> {
    try {
      console.log(
        `Searching teachers by name with term: ${term}, etablissementId: ${etablissementId || 'none'}`,
      );

      // Create a query to search for users with TEACHER role
      const query = this.userRepository
        .createQueryBuilder('user')
        .where('user.role = :role', { role: Role.TEACHER })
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
      console.log(`Found ${users.length} matching teacher users`);

      // Get the teacher profiles for these users with error handling
      const userIds = users.map((user) => user.id);
      let profiles = [];

      try {
        // First try with all relations
        profiles = await this.teacherProfileRepository.find({
          where: { userId: In(userIds) },
          relations: ['subjects', 'etablissement'],
        });
        console.log(`Found ${profiles.length} teacher profiles with relations`);
      } catch (profileError) {
        console.error(
          'Error fetching teacher profiles with relations:',
          profileError,
        );

        try {
          // If that fails, try without relations
          profiles = await this.teacherProfileRepository.find({
            where: { userId: In(userIds) },
          });
          console.log(
            `Found ${profiles.length} teacher profiles without relations`,
          );

          // For each profile, try to manually load subjects if possible
          for (const profile of profiles) {
            try {
              // Try to load subjects using raw SQL to avoid ORM issues
              const subjectsResult = await this.teacherProfileRepository.query(
                `
                SELECT s.* FROM subject s
                JOIN teacher_subjects ts ON s.id = ts.subject_id
                WHERE ts.teacher_id = $1
              `,
                [profile.id],
              );

              profile.subjects = subjectsResult || [];
            } catch (subjectsError) {
              console.error(
                `Error loading subjects for teacher ${profile.id}:`,
                subjectsError,
              );
              profile.subjects = [];
            }
          }
        } catch (fallbackError) {
          console.error(
            'Error fetching teacher profiles without relations:',
            fallbackError,
          );
          // If all else fails, continue with empty profiles array
          profiles = [];
        }
      }

      // Map users to Teacher instances
      return users.map((user) => {
        const profile = profiles.find((p) => p.userId === user.id);
        if (!profile) {
          // Create a minimal Teacher instance if no profile exists
          return new Teacher({
            ...user,
            subjects: [],
            etablissement: null,
          });
        }
        return Teacher.fromEntities(user, profile);
      });
    } catch (error) {
      console.error('Error searching teachers by name:', error);
      return []; // Return empty array instead of throwing an error
    }
  }

  /**
   * Updates a teacher's information
   *
   * @param {string} id - The unique identifier of the teacher to update
   * @param {UpdateTeacherDto} updateTeacherDto - The data transfer object containing updated teacher information
   * @returns {Promise<Teacher>} The updated teacher entity
   * @throws {NotFoundException} When teacher with given ID is not found
   * @throws {BadRequestException} When subject IDs or establishment ID is invalid
   * @throws {Error} When database operation fails
   */
  async update(
    id: string,
    updateTeacherDto: UpdateTeacherDto,
    etablissementId?: string,
  ): Promise<Teacher> {
    try {
      // First get the teacher using our findOne method
      const teacher = await this.findOne(id, etablissementId);

      // Map establishmentId to etablissementId for database compatibility
      if (updateTeacherDto.establishmentId) {
        updateTeacherDto['etablissementId'] = updateTeacherDto.establishmentId;
        delete updateTeacherDto.establishmentId; // Remove the original property to avoid conflicts
      }

      // Update basic fields if provided
      if (updateTeacherDto.firstname !== undefined) {
        teacher.firstname = updateTeacherDto.firstname;
      }
      if (updateTeacherDto.lastname !== undefined) {
        teacher.lastname = updateTeacherDto.lastname;
      }
      if (updateTeacherDto.email !== undefined) {
        // Check if another user already has this email
        const existingUser = await this.userRepository.findOne({
          where: { email: updateTeacherDto.email, id: Not(id) },
        });

        if (existingUser) {
          throw new BadRequestException(
            'A user with this email already exists',
          );
        }
        teacher.email = updateTeacherDto.email;
      }
      if (updateTeacherDto.gender !== undefined) {
        // Normalize gender to uppercase
        teacher.gender = updateTeacherDto.gender.toUpperCase();
      }
      if (updateTeacherDto.title !== undefined) {
        teacher.title = updateTeacherDto.title;
      }

      // Only update password if it's provided and not empty
      if (
        updateTeacherDto.password !== undefined &&
        updateTeacherDto.password.trim() !== ''
      ) {
        // Hash the new password before updating
        teacher.password = await bcrypt.hash(updateTeacherDto.password, 10);
      }

      // Update address if provided
      if (updateTeacherDto.address !== undefined) {
        teacher.address = updateTeacherDto.address;
      }
      // Update phone if provided
      if (updateTeacherDto.phone !== undefined) {
        teacher.phone = updateTeacherDto.phone;
      }
      // Update avatar if provided
      if (updateTeacherDto.avatar !== undefined) {
        teacher.avatar = updateTeacherDto.avatar;
      }
      // Update subjects if provided
      if (updateTeacherDto.subjectIds !== undefined) {
        if (updateTeacherDto.subjectIds.length > 0) {
          const subjects = await this.subjectRepository.findBy({
            id: In(updateTeacherDto.subjectIds),
          });
          teacher.subjects = subjects;
        } else {
          teacher.subjects = [];
        }
      }

      // Update etablissement if provided
      if (updateTeacherDto['etablissementId'] !== undefined) {
        const etablissement = await this.etablissementRepository.findOneBy({
          id: updateTeacherDto['etablissementId'],
        });

        if (!etablissement) {
          throw new BadRequestException(
            'Etablissement not found with the provided ID',
          );
        }

        teacher.etablissement = etablissement;
        teacher.etablissementId = updateTeacherDto['etablissementId'];
      }

      // Update the timestamp and updatedBy
      teacher.updatedAt = new Date();
      teacher.updatedBy = updateTeacherDto.updatedBy || 'system';

      // Save the updated teacher using the UserRepository service
      const updatedTeacher =
        await this.userRepositoryService.saveTeacher(teacher);
      return updatedTeacher;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      console.error('Error updating teacher:', error);
      throw new Error(`Failed to update teacher: ${error.message}`);
    }
  }

  /**
   * Removes a teacher from the system
   *
   * @param {string} id - The unique identifier of the teacher to remove
   * @returns {Promise<void>}
   * @throws {NotFoundException} When teacher with given ID is not found
   * @throws {Error} When database operation fails
   */
  async remove(id: string, etablissementId?: string): Promise<void> {
    try {
      // First check if the teacher exists
      const teacher = await this.findOne(id, etablissementId);

      // Use a transaction to handle the deletion
      const queryRunner =
        this.userRepository.manager.connection.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        // First, delete the teacher profile
        await queryRunner.manager.delete('teacher_profile', { userId: id });

        // Then, update the user to remove the etablissementId
        await queryRunner.manager.update(UserEntity, id, {
          etablissementId: null,
        });

        // Finally, delete the user
        const deleteResult = await queryRunner.manager.delete(UserEntity, id);

        if (deleteResult.affected === 0) {
          throw new BadRequestException(
            `Failed to delete teacher with ID ${id}`,
          );
        }

        await queryRunner.commitTransaction();
        console.log('Teacher deleted successfully');
      } catch (error) {
        await queryRunner.rollbackTransaction();
        console.error('Transaction failed:', error);

        // Try a direct SQL approach as a last resort
        try {
          // First, delete the teacher profile
          await this.userRepository.query(
            `DELETE FROM "teacher_profile" WHERE "userId" = $1`,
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

          console.log('Teacher deleted via direct SQL');
        } catch (sqlError) {
          console.error('SQL delete failed:', sqlError);
          throw new BadRequestException(
            `Failed to delete teacher: ${sqlError.message}`,
          );
        }
      } finally {
        await queryRunner.release();
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to delete teacher: ${error.message}`);
    }
  }

  /**
   * Finds teachers by establishment ID
   * @param etablissementId The ID of the establishment
   * @returns Array of teachers in the establishment
   */
  async findByEtablissement(etablissementId: string): Promise<Teacher[]> {
    // Get all users with Teacher role in the establishment
    const users = await this.userRepository.find({
      where: {
        role: Role.TEACHER,
        etablissementId,
      },
    });

    // Get all Teacher profiles in the establishment
    const profiles = await this.teacherProfileRepository.find({
      where: { etablissementId },
      relations: ['subjects'],
    });

    // Map users to Teacher instances
    return users.map((user) => {
      const profile = profiles.find((p) => p.userId === user.id);
      if (!profile) {
        // Create a minimal Teacher instance if no profile exists
        return new Teacher({
          ...user,
          subjects: [],
        });
      }
      return Teacher.fromEntities(user, profile);
    });
  }

  /**
   * Counts the number of teachers in a specific establishment
   * @param etablissementId The ID of the establishment
   * @returns The count of teachers
   */
  async countByEtablissement(etablissementId: string): Promise<number> {
    return this.userRepository.count({
      where: {
        role: Role.TEACHER,
        etablissementId,
      },
    });
  }

  /**
   * Counts the number of unique subjects taught in a specific establishment
   * @param etablissementId The ID of the establishment
   * @returns The count of unique subjects
   */
  async countSubjectsByEtablissement(etablissementId: string): Promise<number> {
    // Get all teachers in the establishment with their subjects
    const teachers = await this.findByEtablissement(etablissementId);

    // Create a Set to store unique subject IDs
    const uniqueSubjectIds = new Set<string>();

    // Add all subject IDs to the Set
    teachers.forEach((teacher) => {
      if (teacher.subjects && teacher.subjects.length > 0) {
        teacher.subjects.forEach((subject) => {
          uniqueSubjectIds.add(subject.id);
        });
      }
    });

    // Return the size of the Set (number of unique subjects)
    return uniqueSubjectIds.size;
  }
}
