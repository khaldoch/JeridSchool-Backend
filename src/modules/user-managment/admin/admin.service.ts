import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import {
  checkUniqueField,
  checkPasswordStrength,
} from '@/common/validation/entity-validation.utils';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin } from './entities/admin.entity';
import { AdminProfile } from './entities/admin-profile.entity';
import { UserEntity } from '@/gloabal/UserEntity';
import { UserRepository } from '@/gloabal/user.repository';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import * as bcrypt from 'bcrypt';
import { Role } from '@/auth/enums/role.enum';
import { ResendService } from '@/mailgun/resend.service';
import { Etablissement } from '../../etablissement/entities/etablissement.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(AdminProfile)
    private readonly adminProfileRepository: Repository<AdminProfile>,
    @InjectRepository(Etablissement)
    private readonly etablissementRepository: Repository<Etablissement>,
    private readonly resendService: ResendService,
    private readonly userRepositoryService: UserRepository,
  ) {}

  async create(createAdminDto: CreateAdminDto): Promise<Admin> {
    try {
      // Unique email
      await checkUniqueField(
        this.userRepository,
        'email',
        createAdminDto.email,
        'User',
      );
      // Unique CIN
      await checkUniqueField(
        this.userRepository,
        'cin',
        createAdminDto.cin,
        'User',
      );
      // Password strength
      checkPasswordStrength(createAdminDto.password);

      // Find the etablissement
      const etablissement = await this.etablissementRepository.findOne({
        where: { id: createAdminDto.etablissementId },
      });

      if (!etablissement) {
        throw new NotFoundException(
          `Etablissement with ID ${createAdminDto.etablissementId} not found`,
        );
      }

      const hashedPassword = await bcrypt.hash(createAdminDto.password, 10);
      // Store the original password to send in the email
      const originalPassword = createAdminDto.password;

      // Create a new Admin instance with the DTO data
      const admin = new Admin({
        cin: createAdminDto.cin,
        firstname: createAdminDto.firstname,
        lastname: createAdminDto.lastname,
        email: createAdminDto.email,
        password: hashedPassword,
        avatar: createAdminDto.avatar,
        birthday: createAdminDto.birthday,
        gender: createAdminDto.gender,
        isActive: createAdminDto.isActive || false,
        role: Role.ADMIN,
        etablissementId: createAdminDto.etablissementId,
        createdBy: createAdminDto.createdBy,
        etablissement: etablissement,
      });

      console.log(
        'Creating admin with etablissementId:',
        createAdminDto.etablissementId,
      );

      // Use the UserRepository service to save the Admin
      const savedAdmin = await this.userRepositoryService.saveAdmin(admin);

      // Send credentials email
      try {
        await this.resendService.sendAccessCredentials(savedAdmin.email, {
          firstname: savedAdmin.firstname,
          lastname: savedAdmin.lastname,
          email: savedAdmin.email,
          password: originalPassword,
          role: 'Admin',
        });
        console.log('Admin credentials email sent successfully');
      } catch (emailError) {
        console.error('Failed to send admin credentials email:', emailError);
        // Don't throw an error here, as we still want to return the created admin
      }

      delete savedAdmin.password;
      return savedAdmin;
    } catch (error) {
      // If it's a FieldValidationException, pass it through directly
      if (
        error.response &&
        error.response.message &&
        Array.isArray(error.response.message)
      ) {
        throw error; // Pass through the original field validation exception
      }

      // If it's a known exception type, rethrow it
      if (
        error instanceof ConflictException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      console.error('Error creating admin:', error);
      throw new BadRequestException(`Failed to create admin: ${error.message}`);
    }
  }

  async findAll(etablissementId?: string): Promise<Admin[]> {
    try {
      // Get all users with Admin role
      const queryOptions: any = {
        where: { role: Role.ADMIN },
        select: {
          id: true,
          cin: true,
          firstname: true,
          lastname: true,
          email: true,
          avatar: true,
          gender: true,
          birthday: true,
          role: true,
          isActive: true,
          etablissementId: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true,
          updatedBy: true,
        },
      };

      // If etablissementId is provided, filter by it
      if (etablissementId) {
        queryOptions.where.etablissementId = etablissementId;
      }

      const users = await this.userRepository.find(queryOptions);

      // Get all Admin profiles
      const profileOptions: any = {};
      if (etablissementId) {
        profileOptions.where = { etablissementId };
      }

      const profiles = await this.adminProfileRepository.find({
        ...profileOptions,
        relations: ['etablissement'],
      });

      // Map users to Admin instances
      const admins = users.map((user) => {
        const profile = profiles.find((p) => p.userId === user.id);
        if (!profile) {
          // Create a minimal profile if none exists
          return new Admin({
            ...user,
            etablissement: null,
          });
        }
        return Admin.fromEntities(user, profile);
      });

      return admins;
    } catch (error) {
      console.log(error);
      throw new BadRequestException('Failed to fetch admins');
    }
  }

  async findOne(id: string, etablissementId?: string): Promise<Admin> {
    try {
      // Build the where clause for the user
      const whereClause: any = { id, role: Role.ADMIN };

      // If etablissementId is provided, add it to the where clause
      if (etablissementId) {
        whereClause.etablissementId = etablissementId;
      }

      // Find the user
      const user = await this.userRepository.findOne({
        where: whereClause,
        select: {
          id: true,
          cin: true,
          firstname: true,
          lastname: true,
          email: true,
          avatar: true,
          gender: true,
          birthday: true,
          role: true,
          isActive: true,
          etablissementId: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true,
          updatedBy: true,
        },
      });

      if (!user) {
        throw new NotFoundException(`Admin with ID ${id} not found`);
      }

      // Find the admin profile
      const profile = await this.adminProfileRepository.findOne({
        where: { userId: id },
        relations: ['etablissement'],
      });

      if (!profile) {
        // Return a minimal Admin instance if no profile exists
        return new Admin({
          ...user,
          etablissement: null,
        });
      }

      // Create an Admin instance from the user and profile
      return Admin.fromEntities(user, profile);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException('Failed to fetch admin');
    }
  }

  async findByEtablissement(etablissementId: string): Promise<Admin[]> {
    try {
      // Get all users with Admin role and the specified etablissementId
      const users = await this.userRepository.find({
        where: { role: Role.ADMIN, etablissementId },
        select: {
          id: true,
          cin: true,
          firstname: true,
          lastname: true,
          email: true,
          avatar: true,
          gender: true,
          birthday: true,
          role: true,
          isActive: true,
          etablissementId: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true,
          updatedBy: true,
        },
      });

      if (!users || users.length === 0) {
        throw new NotFoundException(
          `No admins found for Etablissement ID ${etablissementId}`,
        );
      }

      // Get all Admin profiles for the specified etablissementId
      const profiles = await this.adminProfileRepository.find({
        where: { etablissementId },
        relations: ['etablissement'],
      });

      // Map users to Admin instances
      const admins = users.map((user) => {
        const profile = profiles.find((p) => p.userId === user.id);
        if (!profile) {
          // Create a minimal Admin instance if no profile exists
          return new Admin({
            ...user,
            etablissement: null,
          });
        }
        return Admin.fromEntities(user, profile);
      });

      return admins;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException('Failed to fetch admin');
    }
  }

  /**
   * Find admin by email address
   * @param email Email address to search for
   * @returns Promise resolving to an Admin entity or null if not found
   */
  async findByEmail(email: string): Promise<Admin> {
    try {
      // Find the user by email and role
      const user = await this.userRepository.findOne({
        where: { email, role: Role.ADMIN },
        select: {
          id: true,
          cin: true,
          firstname: true,
          lastname: true,
          email: true,
          avatar: true,
          gender: true,
          birthday: true,
          role: true,
          isActive: true,
          etablissementId: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true,
          updatedBy: true,
          password: true, // Include password for authentication purposes
        },
      });

      if (!user) {
        return null;
      }

      // Find the admin profile
      const profile = await this.adminProfileRepository.findOne({
        where: { userId: user.id },
        relations: ['etablissement'],
      });

      if (!profile) {
        // Return a minimal Admin instance if no profile exists
        return new Admin({
          ...user,
          etablissement: null,
        });
      }

      // Create an Admin instance from the user and profile
      return Admin.fromEntities(user, profile);
    } catch (error) {
      console.error(`Error finding admin by email: ${error.message}`);
      throw new Error(`Failed to find admin by email: ${error.message}`);
    }
  }

  async update(
    id: string,
    updateAdminDto: UpdateAdminDto,
    etablissementId?: string,
  ): Promise<Admin> {
    try {
      console.log(`Updating admin with ID: ${id}`);

      // Find the admin by ID and optionally by etablissementId
      const whereClause: any = { id, role: Role.ADMIN };
      if (etablissementId) {
        whereClause.etablissementId = etablissementId;
      }

      // Map establishmentId to etablissementId for database compatibility
      if (updateAdminDto.establishmentId) {
        updateAdminDto['etablissementId'] = updateAdminDto.establishmentId;
        delete updateAdminDto.establishmentId; // Remove the original property to avoid conflicts
      }

      // Find the user
      const user = await this.userRepository.findOneBy(whereClause);
      console.log('Admin user found:', user);

      if (!user) {
        throw new NotFoundException(`Admin with ID ${id} not found`);
      }

      // Find the admin profile
      const profile = await this.adminProfileRepository.findOne({
        where: { userId: id },
        relations: ['etablissement'],
      });

      // Create an Admin instance from the user and profile
      const admin = profile
        ? Admin.fromEntities(user, profile)
        : new Admin({
            ...user,
            etablissement: null,
          });

      // Helper function to check if a value is meaningful (not empty string, null, or undefined)
      const isMeaningfulValue = (value: any): boolean => {
        return value !== undefined && value !== null && value !== '';
      };

      // Prepare update object with only meaningful values
      const updateData: Partial<Admin> = {};

      // Handle basic fields - only update if provided and meaningful
      if (isMeaningfulValue(updateAdminDto.firstname)) {
        updateData.firstname = updateAdminDto.firstname.trim();
      }

      if (isMeaningfulValue(updateAdminDto.lastname)) {
        updateData.lastname = updateAdminDto.lastname.trim();
      }

      if (isMeaningfulValue(updateAdminDto.avatar)) {
        updateData.avatar = updateAdminDto.avatar;
      }

      if (isMeaningfulValue(updateAdminDto.gender)) {
        updateData.gender = updateAdminDto.gender;
      }

      if (updateAdminDto.birthday !== undefined) {
        updateData.birthday = updateAdminDto.birthday;
      }

      if (isMeaningfulValue(updateAdminDto.address)) {
        updateData.address = updateAdminDto.address;
      }

      if (isMeaningfulValue(updateAdminDto.phone)) {
        updateData.phone = updateAdminDto.phone;
      }

      if (updateAdminDto.isActive !== undefined) {
        updateData.isActive = updateAdminDto.isActive;
      }

      if (updateAdminDto.userOnboarding !== undefined) {
        updateData.userOnboarding = updateAdminDto.userOnboarding;
      }

      if (isMeaningfulValue(updateAdminDto.updatedBy)) {
        updateData.updatedBy = updateAdminDto.updatedBy;
      }

      // Handle email - only if provided and meaningful, and check uniqueness
      if (isMeaningfulValue(updateAdminDto.email) && updateAdminDto.email !== admin.email) {
        await checkUniqueField(
          this.userRepository,
          'email',
          updateAdminDto.email,
          'User',
          id,
        );
        updateData.email = updateAdminDto.email.toLowerCase().trim();
      }

      // Handle CIN - only if provided and meaningful, and check uniqueness
      if (isMeaningfulValue(updateAdminDto.cin) && updateAdminDto.cin !== admin.cin) {
        await checkUniqueField(
          this.userRepository,
          'cin',
          updateAdminDto.cin,
          'User',
          id,
        );
        updateData.cin = updateAdminDto.cin;
      }

      // Handle password - only if provided and meaningful
      if (isMeaningfulValue(updateAdminDto.password)) {
        checkPasswordStrength(updateAdminDto.password);
        console.log('Hashing new password...');
        updateData.password = await bcrypt.hash(updateAdminDto.password, 10);
      }

      // Handle etablissementId - only if provided and meaningful
      if (isMeaningfulValue(updateAdminDto['etablissementId'])) {
        updateData.etablissementId = updateAdminDto['etablissementId'];
      }

      console.log('Update data prepared:', Object.keys(updateData));

      // Only proceed with update if there are meaningful changes
      if (Object.keys(updateData).length === 0) {
        console.log('No meaningful changes detected, returning current admin');
        return admin;
      }

      // Apply only the meaningful updates to the admin object
      Object.assign(admin, updateData);

      // Save the updated admin using the UserRepository service
      const updatedAdmin = await this.userRepositoryService.saveAdmin(admin);
      console.log('Updated admin:', updatedAdmin);

      return updatedAdmin;
    } catch (error) {
      console.error('Update error:', error);

      // If it's a FieldValidationException, pass it through directly
      if (
        error.response &&
        error.response.message &&
        Array.isArray(error.response.message)
      ) {
        throw error; // Pass through the original field validation exception
      }

      // If it's a known exception type, rethrow it
      if (
        error instanceof NotFoundException ||
        error instanceof ConflictException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new BadRequestException(error.message || 'Failed to update admin');
    }
  }

  async resetAdmin(
    id: string,
    resetAdminDto: UpdateAdminDto,
    etablissementId?: string,
  ): Promise<Admin> {
    try {
      console.log(`Resetting admin with ID: ${id}`);

      // Find the admin by ID and optionally by etablissementId
      const whereClause: any = { id, role: Role.ADMIN };
      if (etablissementId) {
        whereClause.etablissementId = etablissementId;
      }

      // Map establishmentId to etablissementId for database compatibility
      if (resetAdminDto.establishmentId) {
        resetAdminDto['etablissementId'] = resetAdminDto.establishmentId;
        delete resetAdminDto.establishmentId; // Remove the original property to avoid conflicts
      }

      // Find the user
      const user = await this.userRepository.findOneBy(whereClause);
      console.log('Admin user found for reset:', user);

      if (!user) {
        throw new NotFoundException(`Admin with ID ${id} not found`);
      }

      // Find the admin profile
      const profile = await this.adminProfileRepository.findOne({
        where: { userId: id },
        relations: ['etablissement'],
      });

      // Create an Admin instance from the user and profile
      const admin = profile
        ? Admin.fromEntities(user, profile)
        : new Admin({
            ...user,
            etablissement: null,
          });

      // Helper function to check if a value is meaningful (not empty string, null, or undefined)
      const isMeaningfulValue = (value: any): boolean => {
        return value !== undefined && value !== null && value !== '';
      };

      // Prepare reset object with only meaningful values
      const resetData: Partial<Admin> = {};

      // Handle basic fields - only reset if provided and meaningful
      if (isMeaningfulValue(resetAdminDto.firstname)) {
        resetData.firstname = resetAdminDto.firstname.trim();
      }

      if (isMeaningfulValue(resetAdminDto.lastname)) {
        resetData.lastname = resetAdminDto.lastname.trim();
      }

      if (isMeaningfulValue(resetAdminDto.avatar)) {
        resetData.avatar = resetAdminDto.avatar;
      }

      if (isMeaningfulValue(resetAdminDto.gender)) {
        resetData.gender = resetAdminDto.gender;
      }

      if (resetAdminDto.birthday !== undefined) {
        resetData.birthday = resetAdminDto.birthday;
      }

      if (isMeaningfulValue(resetAdminDto.address)) {
        resetData.address = resetAdminDto.address;
      }

      if (isMeaningfulValue(resetAdminDto.phone)) {
        resetData.phone = resetAdminDto.phone;
      }

      if (resetAdminDto.isActive !== undefined) {
        resetData.isActive = resetAdminDto.isActive;
      }

      if (resetAdminDto.userOnboarding !== undefined) {
        resetData.userOnboarding = resetAdminDto.userOnboarding;
      }

      if (isMeaningfulValue(resetAdminDto.updatedBy)) {
        resetData.updatedBy = resetAdminDto.updatedBy;
      }

      // Handle email - only if provided and meaningful, and check uniqueness
      if (isMeaningfulValue(resetAdminDto.email) && resetAdminDto.email !== admin.email) {
        await checkUniqueField(
          this.userRepository,
          'email',
          resetAdminDto.email,
          'User',
          id,
        );
        resetData.email = resetAdminDto.email.toLowerCase().trim();
      }

      // Handle CIN - only if provided and meaningful, and check uniqueness
      if (isMeaningfulValue(resetAdminDto.cin) && resetAdminDto.cin !== admin.cin) {
        await checkUniqueField(
          this.userRepository,
          'cin',
          resetAdminDto.cin,
          'User',
          id,
        );
        resetData.cin = resetAdminDto.cin;
      }

      // Handle password - only if provided and meaningful (for reset, this allows super admin to set new password)
      if (isMeaningfulValue(resetAdminDto.password)) {
        checkPasswordStrength(resetAdminDto.password);
        console.log('Hashing new password for admin reset...');
        resetData.password = await bcrypt.hash(resetAdminDto.password, 10);
      }

      // Handle etablissementId - only if provided and meaningful
      if (isMeaningfulValue(resetAdminDto['etablissementId'])) {
        resetData.etablissementId = resetAdminDto['etablissementId'];
      }

      console.log('Reset data prepared:', Object.keys(resetData));

      // Only proceed with reset if there are meaningful changes
      if (Object.keys(resetData).length === 0) {
        console.log('No meaningful changes detected for reset, returning current admin');
        return admin;
      }

      // Apply only the meaningful resets to the admin object
      Object.assign(admin, resetData);

      // Save the updated admin using the UserRepository service
      const resetAdmin = await this.userRepositoryService.saveAdmin(admin);
      console.log('Admin reset completed:', resetAdmin);

      // Send notification email if password was reset
      if (resetData.password) {
        try {
          await this.resendService.sendAccessCredentials(resetAdmin.email, {
            firstname: resetAdmin.firstname,
            lastname: resetAdmin.lastname,
            email: resetAdmin.email,
            password: resetAdminDto.password, // Send the original (non-hashed) password
            role: 'Admin',
          });
          console.log('Admin reset credentials email sent successfully');
        } catch (emailError) {
          console.error('Failed to send admin reset credentials email:', emailError);
          // Don't throw an error here, as we still want to return the reset admin
        }
      }

      return resetAdmin;
    } catch (error) {
      console.error('Reset error:', error);

      // If it's a FieldValidationException, pass it through directly
      if (
        error.response &&
        error.response.message &&
        Array.isArray(error.response.message)
      ) {
        throw error; // Pass through the original field validation exception
      }

      // If it's a known exception type, rethrow it
      if (
        error instanceof NotFoundException ||
        error instanceof ConflictException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new BadRequestException(error.message || 'Failed to reset admin');
    }
  }

  async remove(id: string, etablissementId?: string): Promise<void> {
    try {
      // Find the admin by ID and optionally by etablissementId
      const whereClause: any = { id, role: Role.ADMIN };
      if (etablissementId) {
        whereClause.etablissementId = etablissementId;
      }

      console.log('Attempting to delete admin with criteria:', whereClause);

      // First check if the admin exists
      const user = await this.userRepository.findOneBy(whereClause);

      if (!user) {
        throw new NotFoundException(
          `Admin with ID ${id} not found${etablissementId ? ` in establishment ${etablissementId}` : ''}`,
        );
      }

      // Use a transaction to handle the deletion
      const queryRunner =
        this.userRepository.manager.connection.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        // First, delete the admin profile
        await queryRunner.manager.delete('admin_profile', { userId: id });

        // Then, update the user to remove the etablissementId
        await queryRunner.manager.update(UserEntity, id, {
          etablissementId: null,
        });

        // Finally, delete the user
        const deleteResult = await queryRunner.manager.delete(UserEntity, id);

        if (deleteResult.affected === 0) {
          throw new BadRequestException(`Failed to delete admin with ID ${id}`);
        }

        await queryRunner.commitTransaction();
        console.log('Admin deleted successfully');
      } catch (error) {
        await queryRunner.rollbackTransaction();
        console.error('Transaction failed:', error);

        // Try a direct SQL approach as a last resort
        try {
          // First, delete the admin profile
          await this.userRepository.query(
            `DELETE FROM "admin_profile" WHERE "userId" = $1`,
            [id],
          );

          // Then, set the etablissementId to null
          await this.userRepository.query(
            `UPDATE "user" SET "etablissementId" = NULL WHERE id = $1`,
            [id],
          );

          // Finally, delete the user
          const result = await this.userRepository.query(
            `DELETE FROM "user" WHERE id = $1`,
            [id],
          );

          console.log('Admin deleted via direct SQL:', result);
        } catch (sqlError) {
          console.error('SQL delete failed:', sqlError);
          throw new BadRequestException(
            `Failed to delete admin: ${sqlError.message}`,
          );
        }
      } finally {
        await queryRunner.release();
      }
    } catch (error) {
      console.error('Error deleting admin:', error);

      if (error instanceof NotFoundException) {
        throw error;
      }

      // If it's already a BadRequestException, just rethrow it
      if (error instanceof BadRequestException) {
        throw error;
      }

      // Otherwise, create a new BadRequestException with the error message
      throw new BadRequestException(`Failed to delete admin: ${error.message}`);
    }
  }

  async changePassword(
    id: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    try {
      // Find the user by ID and role
      const user = await this.userRepository.findOne({
        where: { id, role: Role.ADMIN },
        select: {
          id: true,
          password: true,
        },
      });

      if (!user) {
        throw new NotFoundException(`Admin with ID ${id} not found`);
      }

      // Verify current password
      const isPasswordValid = await bcrypt.compare(
        currentPassword,
        user.password,
      );
      if (!isPasswordValid) {
        throw new BadRequestException('Current password is incorrect');
      }

      // Hash and update new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await this.userRepository.update(id, {
        password: hashedPassword,
        updatedAt: new Date(),
      });
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to change password');
    }
  }

  async toggleStatus(id: string, etablissementId?: string): Promise<Admin> {
    try {
      // Find the admin by ID and optionally by etablissementId
      const whereClause: any = { id, role: Role.ADMIN };
      if (etablissementId) {
        whereClause.etablissementId = etablissementId;
      }

      // Find the user
      const user = await this.userRepository.findOneBy(whereClause);

      if (!user) {
        throw new NotFoundException(`Admin with ID ${id} not found`);
      }

      // Find the admin profile
      const profile = await this.adminProfileRepository.findOne({
        where: { userId: id },
        relations: ['etablissement'],
      });

      // Create an Admin instance from the user and profile
      const admin = profile
        ? Admin.fromEntities(user, profile)
        : new Admin({
            ...user,
            etablissement: null,
          });

      // Toggle the isActive status
      admin.isActive = !admin.isActive;

      // Save the updated admin using the UserRepository service
      return await this.userRepositoryService.saveAdmin(admin);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException('Failed to toggle admin status');
    }
  }
}
