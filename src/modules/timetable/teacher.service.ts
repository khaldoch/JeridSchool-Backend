import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { UserEntity } from '../../gloabal/UserEntity';
import { TeacherProfile } from '../user-managment/teacher/entities/teacher-profile.entity';
import { Teacher } from '../user-managment/teacher/entities/teacher.entity';
import { Role } from '../../auth/enums/role.enum';

@Injectable()
export class TeacherService {
  private readonly logger = new Logger(TeacherService.name);

  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(TeacherProfile)
    private readonly teacherProfileRepository: Repository<TeacherProfile>,
  ) {}

  /**
   * Find a teacher by ID
   * @param id Teacher ID
   * @returns Teacher object or null if not found
   */
  async findOne(id: string): Promise<Teacher | null> {
    try {
      // Find the user entity
      const user = await this.userRepository.findOne({
        where: { id, role: Role.TEACHER },
      });

      if (!user) {
        return null;
      }

      // Find the teacher profile
      const profile = await this.teacherProfileRepository.findOne({
        where: { userId: id },
        relations: ['subjects', 'etablissement'],
      });

      if (!profile) {
        return null;
      }

      // Combine them into a Teacher object
      return Teacher.fromEntities(user, profile);
    } catch (error) {
      this.logger.error(
        `Error finding teacher with ID ${id}: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Find a teacher by options
   * @param options Query options
   * @returns Teacher object or null if not found
   */
  async findOneByOptions(options: any): Promise<Teacher | null> {
    try {
      // Ensure we're only looking for teachers
      const userOptions = {
        ...options,
        where: {
          ...options.where,
          role: Role.TEACHER,
        },
      };

      // Find the user entity
      const user = await this.userRepository.findOne(userOptions);

      if (!user) {
        return null;
      }

      // Find the teacher profile
      const profile = await this.teacherProfileRepository.findOne({
        where: { userId: user.id },
        relations: ['subjects', 'etablissement'],
      });

      if (!profile) {
        return null;
      }

      // Combine them into a Teacher object
      return Teacher.fromEntities(user, profile);
    } catch (error) {
      this.logger.error(`Error finding teacher with options: ${error.message}`);
      return null;
    }
  }

  /**
   * Find all teachers
   * @returns Array of Teacher objects
   */
  async findAll(): Promise<Teacher[]> {
    try {
      // Find all users with teacher role
      const users = await this.userRepository.find({
        where: { role: Role.TEACHER },
      });

      if (!users || users.length === 0) {
        return [];
      }

      // Get all teacher profiles
      const userIds = users.map((user) => user.id);
      const profiles = await this.teacherProfileRepository.find({
        where: { userId: In(userIds) },
        relations: ['subjects', 'etablissement'],
      });

      // Create a map of profiles by userId for quick lookup
      const profileMap = new Map<string, TeacherProfile>();
      profiles.forEach((profile) => {
        profileMap.set(profile.userId, profile);
      });

      // Combine users and profiles into Teacher objects
      const teachers: Teacher[] = [];
      for (const user of users) {
        const profile = profileMap.get(user.id);
        if (profile) {
          teachers.push(Teacher.fromEntities(user, profile));
        }
      }

      return teachers;
    } catch (error) {
      this.logger.error(`Error finding all teachers: ${error.message}`);
      return [];
    }
  }
}
