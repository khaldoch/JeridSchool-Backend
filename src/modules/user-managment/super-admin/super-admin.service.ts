import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateSuperAdminDto } from './dto/create-super-admin.dto';
import { UpdateSuperAdminDto } from './dto/update-super-admin.dto';
import { SuperAdmin } from './entities/super-admin.entity';
import { SuperAdminProfile } from './entities/super-admin-profile.entity';
import { UserEntity } from '@/gloabal/UserEntity';
import { UserRepository } from '@/gloabal/user.repository';
import { Role } from '@/auth/enums/role.enum';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SuperAdminService {
  constructor(
    @InjectRepository(UserEntity)
    private userRepository: Repository<UserEntity>,
    @InjectRepository(SuperAdminProfile)
    private superAdminProfileRepository: Repository<SuperAdminProfile>,
    private userRepositoryService: UserRepository,
  ) {}

  async create(createSuperAdminDto: CreateSuperAdminDto): Promise<SuperAdmin> {
    try {
      // Check if a user with this email already exists
      const existingUser = await this.userRepository.findOne({
        where: { email: createSuperAdminDto.email },
      });

      if (existingUser) {
        throw new Error(
          `User with email ${createSuperAdminDto.email} already exists`,
        );
      }

      // Hash the password before creating the super admin
      const hashedPassword = await bcrypt.hash(
        createSuperAdminDto.password,
        10,
      );
      createSuperAdminDto.password = hashedPassword;

      // Create a new SuperAdmin instance with the DTO data
      const superAdmin = new SuperAdmin({
        ...createSuperAdminDto,
        role: Role.SUPER_ADMIN,
        isActive: true,
        etablissements: [], // Initialize with empty array
      });

      // Use the UserRepository service to save the SuperAdmin
      return await this.userRepositoryService.saveSuperAdmin(superAdmin);
    } catch (error) {
      console.error('Error creating SuperAdmin:', error);
      throw error; // Re-throw to be caught by the controller
    }
  }

  async findAll(): Promise<SuperAdmin[]> {
    // Get all users with SuperAdmin role
    const users = await this.userRepository.find({
      where: { role: Role.SUPER_ADMIN },
    });

    // Get all SuperAdmin profiles
    const profiles = await this.superAdminProfileRepository.find({
      relations: ['etablissements'],
    });

    // Map users to SuperAdmin instances
    return users.map((user) => {
      const profile = profiles.find((p) => p.userId === user.id);
      return SuperAdmin.fromEntities(user, profile);
    });
  }

  async findOne(id: string): Promise<SuperAdmin> {
    return await this.userRepositoryService.findSuperAdminById(id);
  }

  async update(
    id: string,
    updateSuperAdminDto: UpdateSuperAdminDto,
  ): Promise<SuperAdmin> {
    const superAdmin = await this.findOne(id);
    if (!superAdmin) {
      throw new Error('SuperAdmin not found');
    }

    // Update the SuperAdmin instance
    Object.assign(superAdmin, updateSuperAdminDto);

    // Save the updated SuperAdmin
    return await this.userRepositoryService.saveSuperAdmin(superAdmin);
  }

  async remove(id: string): Promise<void> {
    const superAdmin = await this.findOne(id);
    if (!superAdmin) {
      throw new Error('SuperAdmin not found');
    }

    // Delete the SuperAdmin profile
    await this.superAdminProfileRepository.delete({ userId: id });

    // Delete the user
    await this.userRepository.delete(id);
  }

  async findByEmail(email: string): Promise<SuperAdmin> {
    // Find the user by email
    const user = await this.userRepository.findOne({
      where: { email, role: Role.SUPER_ADMIN },
    });

    if (!user) {
      return null;
    }

    // Find the SuperAdmin profile
    const profile = await this.superAdminProfileRepository.findOne({
      where: { userId: user.id },
      relations: ['etablissements'],
    });

    // Create a SuperAdmin instance from the user and profile
    return SuperAdmin.fromEntities(user, profile);
  }

  async activate(id: string): Promise<SuperAdmin> {
    const superAdmin = await this.findOne(id);
    if (!superAdmin) {
      throw new Error('SuperAdmin not found');
    }

    // Update the isActive property
    superAdmin.isActive = true;

    // Save the updated SuperAdmin
    return await this.userRepositoryService.saveSuperAdmin(superAdmin);
  }

  async deactivate(id: string): Promise<SuperAdmin> {
    const superAdmin = await this.findOne(id);
    if (!superAdmin) {
      throw new Error('SuperAdmin not found');
    }

    // Update the isActive property
    superAdmin.isActive = false;

    // Save the updated SuperAdmin
    return await this.userRepositoryService.saveSuperAdmin(superAdmin);
  }

  /**
   * Find a SuperAdminProfile by user ID
   * If the profile doesn't exist, create it
   * @param userId The ID of the user
   * @returns The SuperAdminProfile
   */
  async findProfileByUserId(userId: string): Promise<SuperAdminProfile> {
    try {
      console.log(`Finding SuperAdminProfile for user ID: ${userId}`);

      // Try to find the profile using a raw query to avoid ORM issues
      const profiles = await this.superAdminProfileRepository.manager.query(
        `SELECT id, "userId", "createdAt", "updatedAt", "createdBy", "updatedBy"
         FROM super_admin_profile
         WHERE "userId" = $1`,
        [userId],
      );

      let profile: SuperAdminProfile;

      // If the profile doesn't exist, create it
      if (!profiles || profiles.length === 0) {
        console.log(`Creating SuperAdminProfile for user ID: ${userId}`);

        // Check if the user exists
        const users = await this.userRepository.manager.query(
          `SELECT id, role FROM "user" WHERE id = $1 AND role = $2`,
          [userId, Role.SUPER_ADMIN],
        );

        if (!users || users.length === 0) {
          console.warn(
            `User with ID ${userId} not found or is not a SuperAdmin`,
          );
          // Create a minimal profile anyway
          profile = new SuperAdminProfile();
          profile.userId = userId;
          profile.etablissements = [];
        } else {
          // Create a new profile
          profile = new SuperAdminProfile({
            userId,
            etablissements: [],
          });
        }

        // Save the profile
        try {
          const result = await this.superAdminProfileRepository.manager.query(
            `INSERT INTO super_admin_profile ("userId") VALUES ($1) RETURNING id`,
            [userId],
          );

          if (result && result.length > 0) {
            profile.id = result[0].id;
            console.log(`Created SuperAdminProfile with ID: ${profile.id}`);
          }
        } catch (saveError) {
          console.error(`Error saving SuperAdminProfile:`, saveError);
          // Return a minimal profile that won't be saved to the database
          return new SuperAdminProfile({
            userId,
            etablissements: [],
          });
        }
      } else {
        // Create a profile object from the raw query result
        profile = new SuperAdminProfile();
        profile.id = profiles[0].id;
        profile.userId = profiles[0].userId;
        profile.createdAt = profiles[0].createdAt;
        profile.updatedAt = profiles[0].updatedAt;
        profile.createdBy = profiles[0].createdBy;
        profile.updatedBy = profiles[0].updatedBy;
        profile.etablissements = [];
      }

      return profile;
    } catch (error) {
      console.error(`Error in findProfileByUserId for ${userId}:`, error);
      // Return a minimal profile that won't be saved to the database
      return new SuperAdminProfile({
        userId,
        etablissements: [],
      });
    }
  }
}
