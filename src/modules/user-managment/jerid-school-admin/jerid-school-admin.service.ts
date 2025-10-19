import { Repository } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { CreateJeridSchoolAdminDto } from './dto/create-jerid-school-admin.dto';
import { UpdateJeridSchoolAdminDto } from './dto/update-jerid-school-admin.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { JeridSchoolAdmin } from './entities/jerid-school-admin.entity';
import { JeridSchoolAdminProfile } from './entities/jerid-school-admin-profile.entity';
import { UserEntity } from '../../../gloabal/UserEntity';
import { UserRepository } from '../../../gloabal/user.repository';
import { Role } from '../../../auth/enums/role.enum';
import * as bcrypt from 'bcrypt';

@Injectable()
export class JeridSchoolAdminService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(JeridSchoolAdminProfile)
    private readonly jeridSchoolAdminProfileRepository: Repository<JeridSchoolAdminProfile>,
    private readonly userRepositoryService: UserRepository,
  ) {}
  async create(
    createJeridSchoolAdminDto: CreateJeridSchoolAdminDto,
  ): Promise<JeridSchoolAdmin> {
    // Check if email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: createJeridSchoolAdminDto.email },
    });

    if (existingUser) {
      throw new Error(
        `User with email ${createJeridSchoolAdminDto.email} already exists`,
      );
    }

    // Hash the password before creating the admin
    const hashedPassword = await bcrypt.hash(
      createJeridSchoolAdminDto.password,
      10,
    );
    createJeridSchoolAdminDto.password = hashedPassword;

    // Create a new JeridSchoolAdmin instance with the DTO data
    const jeridSchoolAdmin = new JeridSchoolAdmin({
      ...createJeridSchoolAdminDto,
      role: Role.JERID_SCHOOL_ADMIN,
      isActive: true,
    });

    // Save the JeridSchoolAdmin using the UserRepository service
    return this.userRepositoryService.saveJeridSchoolAdmin(jeridSchoolAdmin);
  }

  async update(
    id: string,
    updateJeridSchoolAdminDto: UpdateJeridSchoolAdminDto,
  ): Promise<JeridSchoolAdmin> {
    // Find the JeridSchoolAdmin by ID
    const user = await this.userRepository.findOne({
      where: { id, role: Role.JERID_SCHOOL_ADMIN },
    });

    if (!user) {
      throw new Error(`JeridSchoolAdmin with ID ${id} not found`);
    }

    // Find the JeridSchoolAdmin profile
    const profile = await this.jeridSchoolAdminProfileRepository.findOne({
      where: { userId: id },
    });

    // Create a JeridSchoolAdmin instance from the user and profile
    const jeridSchoolAdmin = profile
      ? JeridSchoolAdmin.fromEntities(user, profile)
      : new JeridSchoolAdmin({
          ...user,
        });

    // If email is being updated, check for uniqueness
    if (
      updateJeridSchoolAdminDto.email &&
      updateJeridSchoolAdminDto.email !== jeridSchoolAdmin.email
    ) {
      const existingUser = await this.userRepository.findOne({
        where: { email: updateJeridSchoolAdminDto.email },
      });

      if (existingUser) {
        throw new Error(
          `User with email ${updateJeridSchoolAdminDto.email} already exists`,
        );
      }
    }

    // If password is being updated, hash it
    if (updateJeridSchoolAdminDto.password) {
      updateJeridSchoolAdminDto.password = await bcrypt.hash(
        updateJeridSchoolAdminDto.password,
        10,
      );
    }

    // Update the JeridSchoolAdmin instance
    Object.assign(jeridSchoolAdmin, updateJeridSchoolAdminDto);

    // Ensure role remains as JERID_SCHOOL_ADMIN
    jeridSchoolAdmin.role = Role.JERID_SCHOOL_ADMIN;

    // Save the updated JeridSchoolAdmin using the UserRepository service
    return this.userRepositoryService.saveJeridSchoolAdmin(jeridSchoolAdmin);
  }
}
