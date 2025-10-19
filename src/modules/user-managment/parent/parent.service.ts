import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager, In, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateParentDto } from './dto/create-parent.dto';
import { UpdateParentDto } from './dto/update-parent.dto';
import { Parent } from './entities/parent.entity';
import { ParentProfile } from './entities/parent-profile.entity';
import { Student } from 'src/modules/user-managment/student/entities/student.entity';
import { StudentProfile } from '../student/entities/student-profile.entity';
import * as bcrypt from 'bcrypt';
import { Role } from '@/auth/enums/role.enum';
import { Etablissement } from '@/modules/etablissement/entities/etablissement.entity';
import { Attendance } from '@/modules/attendance/entities/attendance.entity';
import { UserEntity } from '@/gloabal/UserEntity';
import { UserRepository } from '@/gloabal/user.repository';

@Injectable()
export class ParentService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(ParentProfile)
    private readonly parentProfileRepository: Repository<ParentProfile>,
    @InjectRepository(Etablissement)
    private readonly etablissementRepository: Repository<Etablissement>,
    @InjectRepository(Student)
    private readonly studentRepository: Repository<Student>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    private readonly entityManager: EntityManager,
    private readonly userRepositoryService: UserRepository,
  ) {}

  async create(createParentDto: CreateParentDto): Promise<Parent> {
    const { studentIds, ...parentData } = createParentDto;

    // Check if email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: parentData.email },
    });

    if (existingUser) {
      throw new BadRequestException(
        `User with email ${parentData.email} already exists`,
      );
    }

    // Hash the password before creating the parent
    const hashedPassword = await bcrypt.hash(createParentDto.password, 10);
    createParentDto.password = hashedPassword;

    // Create parent instance
    const parent = new Parent(parentData);

    // Set the role to PARENT
    parent.role = Role.PARENT;

    // Set the password
    parent.password = hashedPassword;

    // Set isActive to true by default if not specified
    if (parent.isActive === undefined) {
      parent.isActive = true;
    }

    // Find the etablissement if etablissementId is provided
    if (createParentDto.etablissementId) {
      const etablissement = await this.etablissementRepository.findOne({
        where: { id: createParentDto.etablissementId },
      });

      if (!etablissement) {
        throw new NotFoundException(
          `Etablissement with ID ${createParentDto.etablissementId} not found`,
        );
      }

      parent.etablissementId = createParentDto.etablissementId;
    }

    // Handle students if provided
    if (studentIds && studentIds.length > 0) {
      // Use StudentProfile entity instead of Student wrapper class
      const studentProfiles = await this.entityManager.findBy(StudentProfile, {
        userId: In(studentIds),
      });

      if (studentProfiles.length !== studentIds.length) {
        const foundIds = studentProfiles.map((profile) => profile.userId);
        const missingIds = studentIds.filter((id) => !foundIds.includes(id));
        throw new BadRequestException(
          `Students not found with IDs: ${missingIds.join(', ')}`,
        );
      }

      // In the composition model, we need to handle this differently
      // For backward compatibility, we'll continue to use the wrapper class
      parent.students = studentProfiles;
      console.log('Parent with students:', parent);
    }

    console.log('Creating parent:', parent);
    // Save the parent using the UserRepository service
    return this.userRepositoryService.saveParent(parent);
  }

  async findAll(etablissementId?: string): Promise<Parent[]> {
    try {
      console.log(
        `Finding all parents with etablissementId: ${etablissementId || 'none'}`,
      );

      // Get all users with Parent role
      const queryOptions: any = {
        where: { role: Role.PARENT },
        order: { createdAt: 'DESC' },
      };

      // If etablissementId is provided, filter by it
      if (etablissementId) {
        queryOptions.where.etablissementId = etablissementId;
      }

      const users = await this.userRepository.find(queryOptions);
      console.log(`Found ${users.length} parent users`);

      // Get all Parent profiles
      // Note: ParentProfile doesn't have etablissementId field, so we can't filter by it directly
      const profiles = await this.parentProfileRepository.find({
        relations: ['students'],
      });
      console.log(`Found ${profiles.length} parent profiles`);

      // Map users to Parent instances
      const parents = users.map((user) => {
        const profile = profiles.find((p) => p.userId === user.id);
        if (!profile) {
          // Create a minimal profile if none exists
          return new Parent({
            ...user,
            students: [],
          });
        }
        return Parent.fromEntities(user, profile);
      });

      return parents;
    } catch (error) {
      console.error(`Error in findAll parents: ${error.message}`, error.stack);
      // Return empty array instead of throwing an error
      return [];
    }
  }

  async findOne(id: string, etablissementId?: string): Promise<Parent> {
    // Build the where clause for the user
    const whereClause: any = { id, role: Role.PARENT };

    // If etablissementId is provided, add it to the where clause
    if (etablissementId) {
      whereClause.etablissementId = etablissementId;
    }

    // Find the user
    const user = await this.userRepository.findOne({
      where: whereClause,
    });

    if (!user) {
      throw new NotFoundException(`Parent with ID ${id} not found`);
    }

    // Find the parent profile
    const profile = await this.parentProfileRepository.findOne({
      where: { userId: id },
      relations: ['students'],
    });

    if (!profile) {
      // Return a minimal Parent instance if no profile exists
      return new Parent({
        ...user,
        students: [],
      });
    }

    // Create a Parent instance from the user and profile
    return Parent.fromEntities(user, profile);
  }

  /**
   * Find parent by email address
   * @param email Email address to search for
   * @returns Promise resolving to a Parent entity or null if not found
   */
  async findByEmail(email: string): Promise<Parent> {
    try {
      // Find the user by email and role
      const user = await this.userRepository.findOne({
        where: { email, role: Role.PARENT },
      });

      if (!user) {
        return null;
      }

      // Find the parent profile
      const profile = await this.parentProfileRepository.findOne({
        where: { userId: user.id },
        relations: ['students'],
      });

      if (!profile) {
        // Return a minimal Parent instance if no profile exists
        return new Parent({
          ...user,
          students: [],
        });
      }

      // Create a Parent instance from the user and profile
      return Parent.fromEntities(user, profile);
    } catch (error) {
      console.error(`Error finding parent by email: ${error.message}`);
      throw new Error(`Failed to find parent by email: ${error.message}`);
    }
  }

  async update(
    id: string,
    updateParentDto: UpdateParentDto,
    etablissementId?: string,
  ): Promise<Parent> {
    const { studentIds, establishmentId, ...updateData } = updateParentDto;

    // First check if parent exists
    const parent = await this.findOne(id, etablissementId);

    // Map establishmentId to etablissementId for database compatibility
    if (establishmentId) {
      updateData['etablissementId'] = establishmentId;
    }

    // If email is being updated, check for uniqueness
    if (updateData.email && updateData.email !== parent.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: updateData.email },
      });

      if (existingUser) {
        throw new BadRequestException(
          `User with email ${updateData.email} already exists`,
        );
      }
    }

    // Handle password update - only hash if provided and not empty
    if (updateData.password) {
      if (updateData.password.trim() === '') {
        // If password is empty string, remove it to keep the old password
        delete updateData.password;
      } else {
        // Otherwise hash the new password
        updateData.password = await bcrypt.hash(updateData.password, 10);
      }
    }

    // Update basic parent data
    Object.assign(parent, updateData);

    // Ensure role remains as PARENT
    parent.role = Role.PARENT;

    // Handle students update if provided
    if (studentIds && studentIds.length > 0) {
      // First, verify all students exist and are valid
      const students = await this.userRepository.find({
        where: {
          id: In(studentIds),
          role: Role.STUDENT,
        },
      });

      if (students.length !== studentIds.length) {
        const foundIds = students.map((s) => s.id);
        const missingIds = studentIds.filter((id) => !foundIds.includes(id));
        throw new BadRequestException(
          `Students not found with IDs: ${missingIds.join(', ')}`,
        );
      }

      // Now get or create student profiles
      let studentProfiles = await this.entityManager.find(StudentProfile, {
        where: { userId: In(studentIds) },
      });

      // Create profiles for any students that don't have them
      const existingProfileUserIds = studentProfiles.map((p) => p.userId);
      const studentsNeedingProfiles = students.filter(
        (s) => !existingProfileUserIds.includes(s.id),
      );

      if (studentsNeedingProfiles.length > 0) {
        const newProfiles = studentsNeedingProfiles.map((student) => {
          const profile = new StudentProfile();
          profile.userId = student.id;
          profile.etablissementId = student.etablissementId;
          return profile;
        });

        const savedNewProfiles = await this.entityManager.save(
          StudentProfile,
          newProfiles,
        );
        studentProfiles = [...studentProfiles, ...savedNewProfiles];
      }

      // Get or create parent profile
      let parentProfile = await this.parentProfileRepository.findOne({
        where: { userId: parent.id },
        relations: ['students'],
      });

      if (!parentProfile) {
        parentProfile = new ParentProfile();
        parentProfile.userId = parent.id;
        parentProfile.students = [];
        parentProfile = await this.parentProfileRepository.save(parentProfile);
      }

      // Update parent profile with student profiles
      parentProfile.students = studentProfiles;
      await this.parentProfileRepository.save(parentProfile);

      // Update the parent object for return
      parent.students = studentProfiles;
    }

    // Save the updated parent using the UserRepository service
    const savedParent = await this.userRepositoryService.saveParent(parent);

    // Return the complete updated parent with all relationships
    return this.findOne(savedParent.id, savedParent.etablissementId);
  }

  async remove(id: string, etablissementId?: string): Promise<void> {
    // First check if parent exists
    const parent = await this.findOne(id, etablissementId);

    // Use a transaction to handle the deletion
    const queryRunner =
      this.userRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // First, delete the parent profile
      await queryRunner.manager.delete('parent_profile', { userId: id });

      // Then, update the user to remove the etablissementId
      await queryRunner.manager.update(UserEntity, id, {
        etablissementId: null,
      });

      // Finally, delete the user
      const deleteResult = await queryRunner.manager.delete(UserEntity, id);

      if (deleteResult.affected === 0) {
        throw new BadRequestException(`Failed to delete parent with ID ${id}`);
      }

      await queryRunner.commitTransaction();
      console.log('Parent deleted successfully');
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('Transaction failed:', error);

      // Try a direct SQL approach as a last resort
      try {
        // First, delete the parent profile
        await this.userRepository.query(
          `DELETE FROM "parent_profile" WHERE "userId" = $1`,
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

        console.log('Parent deleted via direct SQL');
      } catch (sqlError) {
        console.error('SQL delete failed:', sqlError);
        throw new BadRequestException(
          `Failed to delete parent: ${sqlError.message}`,
        );
      }
    } finally {
      await queryRunner.release();
    }
  }
  async searchByName(
    term: string,
    etablissementId?: string,
  ): Promise<Parent[]> {
    // Create a query to search for users with PARENT role
    const query = this.userRepository
      .createQueryBuilder('user')
      .where('user.role = :role', { role: Role.PARENT })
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

    // Get the parent profiles for these users
    const userIds = users.map((user) => user.id);
    const profiles = await this.parentProfileRepository.find({
      where: { userId: In(userIds) },
      relations: ['students'],
    });

    // Map users to Parent instances
    return users.map((user) => {
      const profile = profiles.find((p) => p.userId === user.id);
      if (!profile) {
        // Create a minimal Parent instance if no profile exists
        return new Parent({
          ...user,
          students: [],
        });
      }
      return Parent.fromEntities(user, profile);
    });
  }

  /**
   * Get all children of a parent with their attendance records
   * @param parentId The UUID of the parent
   * @param startDate Optional start date (YYYY-MM-DD) for attendance records
   * @param endDate Optional end date (YYYY-MM-DD) for attendance records
   * @returns Array of children with their attendance records
   */
  async getChildrenWithAttendance(
    parentId: string,
    startDate?: string,
    endDate?: string,
  ): Promise<any[]> {
    // Find the parent using our new repository structure
    const parent = await this.findOne(parentId);

    if (!parent) {
      throw new NotFoundException(`Parent with ID ${parentId} not found`);
    }

    // Find the parent profile to get the students
    const parentProfile = await this.parentProfileRepository.findOne({
      where: { userId: parentId },
      relations: ['students', 'students.class'],
    });

    if (
      !parentProfile ||
      !parentProfile.students ||
      parentProfile.students.length === 0
    ) {
      return [];
    }

    // Get student IDs
    const studentIds = parentProfile.students.map((student) => student.userId);

    // Process each student to include attendance data
    const results = await Promise.all(
      parentProfile.students.map(async (student) => {
        // Get the student user entity to access user properties
        const studentUser = await this.userRepository.findOne({
          where: { id: student.userId },
        });

        // Get attendance records for this student
        const attendanceQueryBuilder = this.attendanceRepository
          .createQueryBuilder('attendance')
          .leftJoinAndSelect('attendance.session', 'session')
          .where('attendance.studentId = :studentId', {
            studentId: student.userId,
          });

        // Apply date filters if provided
        if (startDate) {
          attendanceQueryBuilder.andWhere('attendance.date >= :startDate', {
            startDate,
          });
        }

        if (endDate) {
          attendanceQueryBuilder.andWhere('attendance.date <= :endDate', {
            endDate,
          });
        }

        // Get attendance records
        const attendanceRecords = await attendanceQueryBuilder.getMany();

        // Return student with attendance records and class info
        return {
          id: student.userId,
          firstname: studentUser?.firstname,
          lastname: studentUser?.lastname,
          email: studentUser?.email,
          classId: student.class?.id,
          className: student.class?.name,
          attendanceRecords: attendanceRecords.map((record) => {
            // Get session information if available
            let sessionData = null;
            if (record.sessionId) {
              // Try to get session information
              sessionData = attendanceQueryBuilder.expressionMap.aliases.find(
                (alias) => alias.name === 'session',
              )?.metadata;
            }

            return {
              id: record.id,
              date: record.date,
              status: record.status,
              notes: record.notes,
              reason: record.reason,
              // Use attendance record data directly since it's now available
              className: record.className || sessionData?.className || null,
              subjectName:
                record.subjectName || sessionData?.subjectName || null,
              day: record.day || sessionData?.day || null,
              timeSlot: record.timeSlot || sessionData?.timeSlot || null,
            };
          }),
        };
      }),
    );

    return results;
  }

  async getChildren(
    parentId: string,
    etablissementId?: string,
  ): Promise<Student[]> {
    // First verify the parent exists and belongs to the correct establishment
    await this.findOne(parentId, etablissementId);

    // Get the parent profile with students relation
    const parentProfile = await this.parentProfileRepository.findOne({
      where: { userId: parentId },
      relations: ['students'],
    });

    if (!parentProfile) {
      return [];
    }

    // Get the student users for these profiles
    const studentUserIds = parentProfile.students.map(
      (student) => student.userId,
    );

    const studentUsers = await this.userRepository.find({
      where: { id: In(studentUserIds) },
      relations: ['studentProfile'],
    });

    // Map the student users to Student entities using the fromEntities static method
    return studentUsers.map((user) => {
      return Student.fromEntities(user, user.studentProfile);
    });
  }
}
