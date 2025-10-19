import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateB2CClientDto } from './dto/create-b2c-client.dto';
import { UpdateB2CClientDto } from './dto/update-b2c-client.dto';
import { B2CClient } from './entities/b2c-client.entity';
import { B2CClientProfile } from './entities/b2c-client-profile.entity';
import * as bcrypt from 'bcrypt';
import { ResendService } from '@/mailgun/resend.service';
import {
  checkUniqueField,
  checkPasswordStrength,
} from '@/common/validation/entity-validation.utils';
import { isUUID } from 'class-validator';
import { UserEntity } from '../../../gloabal/UserEntity';
import { Role } from '@/auth/enums/role.enum';

@Injectable()
export class B2CClientService {
  constructor(
    @InjectRepository(UserEntity)
    private userRepository: Repository<UserEntity>,
    @InjectRepository(B2CClientProfile)
    private b2cClientProfileRepository: Repository<B2CClientProfile>,
    private resendService: ResendService,
  ) {}

  async create(createB2CClientDto: CreateB2CClientDto): Promise<B2CClient> {
    try {
      // Validate unique fields
      await checkUniqueField(
        this.userRepository,
        'email',
        createB2CClientDto.email,
        'User',
      );

      // Password strength
      checkPasswordStrength(createB2CClientDto.password);

      // Minimum age (birthday) - only check if birthday is provided
      if (createB2CClientDto.birthday) {
        // Make sure the birthday is not in the future
        const birthDate = new Date(createB2CClientDto.birthday);
        const now = new Date();
        if (birthDate > now) {
          // If birthday is in the future, set it to 18 years ago from today
          const eighteenYearsAgo = new Date();
          eighteenYearsAgo.setFullYear(now.getFullYear() - 18);
          createB2CClientDto.birthday = eighteenYearsAgo;
        } else {
          // Check if the birthday meets minimum age requirements
          const birthDate = new Date(createB2CClientDto.birthday);
          const age =
            now.getFullYear() -
            birthDate.getFullYear() -
            (now.getMonth() < birthDate.getMonth() ||
            (now.getMonth() === birthDate.getMonth() &&
              now.getDate() < birthDate.getDate())
              ? 1
              : 0);

          // If age is less than 5 years, set to 18 years ago
          if (age < 5) {
            const eighteenYearsAgo = new Date();
            eighteenYearsAgo.setFullYear(now.getFullYear() - 18);
            createB2CClientDto.birthday = eighteenYearsAgo;
          }
        }
      }

      const hashedPassword = await bcrypt.hash(createB2CClientDto.password, 10);
      const originalPassword = createB2CClientDto.password;
      createB2CClientDto.password = hashedPassword;

      // Log for debugging
      console.log('Creating B2C client with:', {
        etablissementId: createB2CClientDto.etablissementId,
      });

      // Create user entity
      const user = new UserEntity({
        cin: createB2CClientDto.cin || '', // Use provided CIN or empty string
        firstname: createB2CClientDto.firstname,
        lastname: createB2CClientDto.lastname,
        password: createB2CClientDto.password,
        role: Role.B2C_CLIENT,
        email: createB2CClientDto.email,
        gender: createB2CClientDto.gender,
        birthday: createB2CClientDto.birthday,
        isActive:
          createB2CClientDto.isActive !== undefined
            ? createB2CClientDto.isActive
            : true, // Default to active
        userOnboarding: createB2CClientDto.userOnboarding ?? true,
        address: createB2CClientDto.address,
        phone: createB2CClientDto.phone,
        etablissementId: createB2CClientDto.etablissementId,
        createdBy: createB2CClientDto.createdBy,
        type: 'B2CClient',
      });

      const savedUser = await this.userRepository.save(user);

      // Create B2C client profile
      const b2cClientProfile = new B2CClientProfile({
        userId: savedUser.id,
        enrolledDate: createB2CClientDto.enrolledDate,
        schoolName: createB2CClientDto.schoolName,
        etablissementId: createB2CClientDto.etablissementId,
        createdBy: createB2CClientDto.createdBy,
      });

      const savedProfile =
        await this.b2cClientProfileRepository.save(b2cClientProfile);

      // Send welcome email
      try {
        await this.resendService.sendAccessCredentials(savedUser.email, {
          firstname: savedUser.firstname,
          lastname: savedUser.lastname,
          email: savedUser.email,
          password: originalPassword,
          role: 'B2C Client',
        });
      } catch (error) {
        console.error('Failed to send welcome email:', error);
        // Continue even if email fails
      }

      // Return combined B2C client
      return B2CClient.fromEntities(savedUser, {
        ...savedProfile,
        etablissement: null, // Will be populated when needed
      } as B2CClientProfile);
    } catch (error) {
      console.error('Error creating B2C client:', error);
      throw error;
    }
  }

  async findAll(etablissementId?: string): Promise<B2CClient[]> {
    try {
      console.log(
        `Finding all B2C clients with etablissementId: ${etablissementId || 'none'}`,
      );

      // Get all users with B2C_CLIENT role
      const queryOptions: any = {
        where: { role: Role.B2C_CLIENT },
      };

      // If etablissementId is provided, filter by it
      if (etablissementId) {
        queryOptions.where.etablissementId = etablissementId;
      }

      const users = await this.userRepository.find(queryOptions);
      console.log(`Found ${users.length} B2C client users`);

      // Get all B2C client profiles
      const profileOptions: any = {};
      if (etablissementId) {
        profileOptions.where = { etablissementId };
      }

      const profiles = await this.b2cClientProfileRepository.find({
        ...profileOptions,
        relations: ['etablissement'],
      });
      console.log(`Found ${profiles.length} B2C client profiles`);

      // Map users to B2CClient instances
      const b2cClients = users.map((user) => {
        const profile = profiles.find((p) => p.userId === user.id);
        if (!profile) {
          // Create a minimal profile if none exists
          return new B2CClient({
            ...user,
            etablissement: null,
          });
        }
        return B2CClient.fromEntities(user, profile);
      });

      return b2cClients;
    } catch (error) {
      console.error(
        `Error in findAll B2C clients: ${error.message}`,
        error.stack,
      );
      // Return empty array instead of throwing an error
      return [];
    }
  }

  async findOne(id: string): Promise<B2CClient> {
    try {
      console.log(`Finding B2C client with ID: ${id}`);

      if (!isUUID(id)) {
        throw new BadRequestException(`Invalid UUID: ${id}`);
      }

      // Find the user by ID and role
      const user = await this.userRepository.findOne({
        where: { id, role: Role.B2C_CLIENT },
      });

      if (!user) {
        throw new NotFoundException(`B2C client with ID ${id} not found`);
      }

      console.log(`Found user with ID: ${id}`, user);

      try {
        // Find the B2C client profile
        const profile = await this.b2cClientProfileRepository.findOne({
          where: { userId: id },
          relations: { etablissement: true },
        });

        console.log(
          `Found B2C client profile for user ID: ${id}`,
          profile || 'No profile found',
        );

        if (!profile) {
          // Return a B2C client with just the user data
          return new B2CClient({
            ...user,
            etablissement: null,
          });
        }

        // Return the combined B2C client
        return B2CClient.fromEntities(user, profile);
      } catch (error) {
        console.error(
          `Error finding B2C client profile for user ID ${id}:`,
          error,
        );
        // Return a B2C client with just the user data
        return new B2CClient({
          ...user,
          etablissement: null,
        });
      }
    } catch (error) {
      console.error(`Error finding B2C client with ID ${id}:`, error);
      throw error;
    }
  }

  async update(
    id: string,
    updateB2CClientDto: UpdateB2CClientDto,
  ): Promise<B2CClient> {
    try {
      console.log(`Updating B2C client with ID: ${id}`);

      if (!isUUID(id)) {
        throw new BadRequestException(`Invalid UUID: ${id}`);
      }

      // Find the user
      const user = await this.userRepository.findOne({
        where: { id, role: Role.B2C_CLIENT },
      });

      if (!user) {
        throw new NotFoundException(`B2C client with ID ${id} not found`);
      }

      // Find the profile
      const profile = await this.b2cClientProfileRepository.findOne({
        where: { userId: id },
        relations: ['etablissement'],
      });

      if (!profile) {
        throw new NotFoundException(
          `B2C client profile for user ID ${id} not found`,
        );
      }

      // Handle password update
      if (updateB2CClientDto.password) {
        // Check password strength
        checkPasswordStrength(updateB2CClientDto.password);
        // Hash the password
        updateB2CClientDto.password = await bcrypt.hash(
          updateB2CClientDto.password,
          10,
        );
      }

      // Update user entity
      Object.assign(user, {
        firstname: updateB2CClientDto.firstname,
        lastname: updateB2CClientDto.lastname,
        password: updateB2CClientDto.password,
        email: updateB2CClientDto.email,
        gender: updateB2CClientDto.gender,
        birthday: updateB2CClientDto.birthday,
        isActive:
          updateB2CClientDto.isActive !== undefined
            ? updateB2CClientDto.isActive
            : user.isActive,
        userOnboarding:
          updateB2CClientDto.userOnboarding !== undefined
            ? updateB2CClientDto.userOnboarding
            : user.userOnboarding,
        address: updateB2CClientDto.address,
        phone: updateB2CClientDto.phone,
        updatedBy: updateB2CClientDto.updatedBy,
      });

      // Only update fields that are provided
      Object.keys(user).forEach((key) => {
        if (user[key] === undefined) {
          delete user[key];
        }
      });

      // Update profile entity
      Object.assign(profile, {
        enrolledDate: updateB2CClientDto.enrolledDate,
        schoolName: updateB2CClientDto.schoolName,
        updatedBy: updateB2CClientDto.updatedBy,
      });

      // Only update fields that are provided
      Object.keys(profile).forEach((key) => {
        if (profile[key] === undefined) {
          delete profile[key];
        }
      });

      // Save the updated entities
      const savedUser = await this.userRepository.save(user);
      const savedProfile = await this.b2cClientProfileRepository.save(profile);

      // Return the updated B2C client
      return B2CClient.fromEntities(savedUser, {
        ...savedProfile,
        etablissement: profile.etablissement,
      } as B2CClientProfile);
    } catch (error) {
      console.error(`Error updating B2C client with ID ${id}:`, error);
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      console.log(`Removing B2C client with ID: ${id}`);

      if (!isUUID(id)) {
        throw new BadRequestException(`Invalid UUID: ${id}`);
      }

      // Find the user
      const user = await this.userRepository.findOne({
        where: { id, role: Role.B2C_CLIENT },
      });

      if (!user) {
        throw new NotFoundException(`B2C client with ID ${id} not found`);
      }

      // Find the profile
      const profile = await this.b2cClientProfileRepository.findOne({
        where: { userId: id },
      });

      // Delete the profile if it exists
      if (profile) {
        await this.b2cClientProfileRepository.remove(profile);
      }

      // Delete the user
      await this.userRepository.remove(user);
    } catch (error) {
      console.error(`Error removing B2C client with ID ${id}:`, error);
      throw error;
    }
  }

  async searchByName(
    term: string,
    etablissementId?: string,
  ): Promise<B2CClient[]> {
    try {
      console.log(
        `Searching for B2C clients with term: ${term} and etablissementId: ${etablissementId || 'none'}`,
      );

      // Create a query to search for users with B2C_CLIENT role
      const query = this.userRepository
        .createQueryBuilder('user')
        .where('user.role = :role', { role: Role.B2C_CLIENT })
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

      // Execute the query
      const users = await query.getMany();
      console.log(`Found ${users.length} B2C clients matching search term`);

      // Convert to B2CClient instances
      const b2cClients = users.map(
        (user) =>
          new B2CClient({
            ...user,
            etablissement: null,
          }),
      );

      return b2cClients;
    } catch (error) {
      console.error(
        `Error searching for B2C clients with term ${term}:`,
        error,
      );
      return [];
    }
  }
}
