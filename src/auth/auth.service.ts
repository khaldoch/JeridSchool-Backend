import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { UserEntity } from '../gloabal/UserEntity';
import { LoginDto } from './dto/login.dto';
import { ResendService } from '../mailgun/resend.service';
import { ConfigService } from '@nestjs/config';
import { JsonWebTokenError } from 'jsonwebtoken';
import { AdminService } from '../modules/user-managment/admin/admin.service';
import { SuperAdminService } from '../modules/user-managment/super-admin/super-admin.service';
import { TeacherService } from '../modules/user-managment/teacher/teacher.service';
import { ParentService } from '../modules/user-managment/parent/parent.service';
import { StudentService } from '../modules/user-managment/student/student.service';
import { Admin } from '../modules/user-managment/admin/entities/admin.entity';
import { SuperAdmin } from '../modules/user-managment/super-admin/entities/super-admin.entity';
import { Teacher } from '../modules/user-managment/teacher/entities/teacher.entity';
import { Parent } from '../modules/user-managment/parent/entities/parent.entity';
import { Student } from '../modules/user-managment/student/entities/student.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private userRepository: Repository<UserEntity>,
    private jwtService: JwtService,
    private resendService: ResendService,
    private configService: ConfigService,
    private adminService: AdminService,
    private superAdminService: SuperAdminService,
    private teacherService: TeacherService,
    private parentService: ParentService,
    private studentService: StudentService,
    @InjectRepository(Admin)
    private adminRepository: Repository<Admin>,
    @InjectRepository(SuperAdmin)
    private superAdminRepository: Repository<SuperAdmin>,
    @InjectRepository(Teacher)
    private teacherRepository: Repository<Teacher>,
    @InjectRepository(Parent)
    private parentRepository: Repository<Parent>,
    @InjectRepository(Student)
    private studentRepository: Repository<Student>,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    try {
      console.log('Validating user with email:', email);

      // Use createQueryBuilder to have more control over the query
      const user = await this.userRepository
        .createQueryBuilder('user')
        .select([
          'user.id',
          'user.firstname',
          'user.lastname',
          'user.password',
          'user.email',
          'user.isActive',
          'user.createdAt',
          'user.updatedAt',
          'user.createdBy',
          'user.updatedBy',
          'user.role',
          'user.etablissementId',
          'user.type',
        ])
        .where('user.email = :email', { email })
        .getOne();

      console.log(
        'Found user:',
        user ? user.id : 'none',
        'with type:',
        user?.type,
      );

      if (!user) {
        console.log('User not found with email:', email);
        return null;
      }

      console.log('Comparing passwords for user:', user.id);
      const passwordMatch = await bcrypt.compare(password, user.password);

      if (passwordMatch) {
        console.log('Password match successful for user:', user.id);
        // Remove password from returned user object
        const { password: _, ...userWithoutPassword } = user;
        return userWithoutPassword;
      } else {
        console.log('Password match failed for user:', user.id);
        return null;
      }
    } catch (error) {
      console.error('Error validating user:', error);
      throw new BadRequestException(`Authentication error: ${error.message}`);
    }
  }

  async login(loginDto: LoginDto) {
    try {
      console.log('Login attempt for email:', loginDto.email);
      let user = await this.validateUser(loginDto.email, loginDto.password);

      if (!user) {
        console.log('Login failed: Invalid credentials');
        throw new UnauthorizedException('Invalid credentials');
      }

      console.log('User authenticated successfully:', user.id);

      // If SuperAdmin, load etablissements relation and patch user object
      if (user.role === 'SuperAdmin') {
        try {
          const superAdmin = await this.superAdminService.findByEmail(
            loginDto.email,
          );

          if (superAdmin) {
            // Add etablissements array (IDs) to user object
            const etablissements = (superAdmin?.etablissements || []).map(
              (e) => ({
                id: e.id,
                name: e.name,
                address: e.address,
                isActive: e.isActive,
              }),
            );

            // Only add etablissements array to user object for SuperAdmin (no etablissementId)
            user = {
              ...user,
              etablissements,
            };
          }
        } catch (error) {
          console.error('Error loading SuperAdmin etablissements:', error);
          // Continue without etablissements if there's an error
        }
      }

      // Generate both access and refresh tokens
      const tokens = await this.generateTokens(user);
      console.log('Tokens generated successfully');

      return {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        user,
      };
    } catch (error) {
      console.error('Login error:', error);
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new BadRequestException(`Login failed: ${error.message}`);
    }
  }

  async decodeJwtAndGetUser(jwt: string) {
    const decoded = this.jwtService.verify(jwt);
    return await this.userRepository.findOne({ where: { id: decoded.sub } });
  }

  // Updated to handle the system user specifically
  async updateUserPassword(userId: string, hashedPassword: string) {
    return await this.userRepository.update(userId, {
      password: hashedPassword,
    });
  }

  // Update user onboarding status
  async updateUserOnboarding(userId: string, userOnboarding: boolean) {
    return await this.userRepository.update(userId, {
      userOnboarding,
    });
  }

  // Update only user language (independent of role-specific update flows)
  async updateUserLanguage(userId: string, language: string) {
    return await this.userRepository.update(userId, { language });
  }

  // Update user profile based on role and provided data
  async updateUserProfile(userId: string, updateProfileDto: any) {
    try {
      console.log('Updating profile for user ID:', userId);
      console.log('Update data:', updateProfileDto);

      // Find the user to determine their type
      const user = await this.findUserById(userId);
      if (!user) {
        throw new NotFoundException(`User with ID ${userId} not found`);
      }

      console.log('Found user with type:', user.type);

      // Extract common fields from the updateProfileDto
      const {
        firstname,
        lastname,
        email,
        birthday,
        gender,
        cin,
        address,
        phone,
        avatar,
        password,
        isActive,
        userOnboarding,
        language,
      } = updateProfileDto;

      // Create a base update object with common fields
      const baseUpdateData: any = {};

      // Only add fields that are present in the updateProfileDto
      if (firstname !== undefined) baseUpdateData.firstname = firstname;
      if (lastname !== undefined) baseUpdateData.lastname = lastname;
      if (email !== undefined) baseUpdateData.email = email;
      if (birthday !== undefined) baseUpdateData.birthday = birthday;
      if (gender !== undefined) baseUpdateData.gender = gender;
      if (cin !== undefined) baseUpdateData.cin = cin;
      if (address !== undefined) baseUpdateData.address = address;
      if (phone !== undefined) baseUpdateData.phone = phone;
      if (avatar !== undefined) baseUpdateData.avatar = avatar;
      if (password !== undefined) baseUpdateData.password = password;
      if (isActive !== undefined) baseUpdateData.isActive = isActive;
      if (userOnboarding !== undefined) baseUpdateData.userOnboarding = userOnboarding;
      if (language !== undefined) baseUpdateData.language = language;

      // Update the user based on their type
      switch (user.type) {
        case 'admin': {
          // Create an admin-specific update object
          const adminUpdateData = { ...baseUpdateData };
          return await this.adminService.update(userId, adminUpdateData);
        }
        case 'superAdmin': {
          // Create a superAdmin-specific update object
          const superAdminUpdateData = { ...baseUpdateData };
          return await this.superAdminService.update(
            userId,
            superAdminUpdateData,
          );
        }
        case 'teacher': {
          // Create a teacher-specific update object
          // For teacher, we need to preserve the existing subjectIds and title
          const teacher = await this.teacherService.findOne(userId);
          const teacherUpdateData = {
            ...baseUpdateData,
            subjectIds: teacher.subjects?.map((s) => s.id) || [],
            title: teacher.title,
          };
          return await this.teacherService.update(userId, teacherUpdateData);
        }
        case 'parent': {
          // Create a parent-specific update object
          // For parent, we need to preserve the existing studentIds
          const parent = await this.parentService.findOne(userId);
          const parentUpdateData = {
            ...baseUpdateData,
            studentIds: parent.students?.map((s) => s.id) || [],
          };
          return await this.parentService.update(userId, parentUpdateData);
        }
        case 'student': {
          // Create a student-specific update object
          // For student, we need to preserve the existing classId and parentId
          try {
            const student = await this.studentService.findOne(userId);
            const studentUpdateData = {
              ...baseUpdateData,
            };

            // Only include classId if it exists and the class is valid
            if (student.class?.id) {
              studentUpdateData.classId = student.class.id;
            }

            // Only include parentId if it exists and we can verify the parent exists
            if (student.parent?.id) {
              try {
                // Verify the parent still exists
                const parentExists = await this.parentService.findOne(student.parent.id);
                if (parentExists) {
                  studentUpdateData.parentId = student.parent.id;
                } else {
                  console.log(`Parent with ID ${student.parent.id} no longer exists, skipping parentId in update`);
                }
              } catch (parentError) {
                console.log(`Error verifying parent ${student.parent.id}, skipping parentId in update:`, parentError.message);
              }
            }

            console.log('Student update data:', studentUpdateData);
            return await this.studentService.update(userId, studentUpdateData);
          } catch (studentError) {
            console.error('Error updating student:', studentError);
            throw new BadRequestException(
              `Failed to update student profile: ${studentError.message}`,
            );
          }
        }
        default:
          // For basic user updates that don't require specific service logic
          const { role, ...updateData } = baseUpdateData;
          // Don't allow role changes through this method
          await this.userRepository.update(userId, updateData);
          return { message: 'Profile updated successfully' };
      }
    } catch (error) {
      console.error('Error updating user profile:', error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(
        `Failed to update profile: ${error.message}`,
      );
    }
  }

  async forgotPassword(email: string) {
    try {
      const user = await this.findUserByEmail(email);

      if (!user) {
        return {
          success: true,
          message:
            'If your email is registered, you will receive a password reset link',
        };
      }

      const payload = {
        sub: user.id,
        email: user.email,
        type: 'password_reset',
      };

      const token = this.jwtService.sign(payload, {
        expiresIn: '1h',
        secret: this.configService.get('JWT_SECRET'),
      });

      const clientUrl = this.configService.get(
        'CLIENT_URL',
        'http://localhost:3001',
      );
      const resetUrl = `${clientUrl}/reset-password?token=${token}`;

      await this.resendService.sendPasswordResetEmail(email, {
        username: user.email,
        resetUrl,
      });

      return {
        success: true,
        message:
          'If your email is registered, you will receive a password reset link',
      };
    } catch (error) {
      console.error('Error in forgotPassword:', error);
      throw new BadRequestException('Failed to process password reset request');
    }
  }

  async resetPassword(token: string, newPassword: string) {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get('JWT_SECRET'),
      });

      if (payload.type !== 'password_reset') {
        throw new UnauthorizedException('Invalid token type');
      }

      const userId = payload.sub;

      const user = await this.findUserById(userId);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);

      await this.updateUserPasswordByType(user, hashedPassword);

      return {
        success: true,
        message: 'Password has been reset successfully',
      };
    } catch (error) {
      if (error instanceof JsonWebTokenError) {
        throw new UnauthorizedException('Invalid or expired token');
      }
      if (
        error instanceof UnauthorizedException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to reset password');
    }
  }

  private async findUserByEmail(email: string) {
    const admin = await this.adminService.findByEmail(email).catch(() => null);
    if (admin) return { ...admin, type: 'admin' };

    const superAdmin = await this.superAdminService
      .findByEmail(email)
      .catch(() => null);
    if (superAdmin) return { ...superAdmin, type: 'superAdmin' };

    const teacher = await this.teacherService
      .findByEmail(email)
      .catch(() => null);
    if (teacher) return { ...teacher, type: 'teacher' };

    const parent = await this.parentService
      .findByEmail(email)
      .catch(() => null);
    if (parent) return { ...parent, type: 'parent' };

    const student = await this.studentService
      .findByEmail(email)
      .catch(() => null);
    if (student) return { ...student, type: 'student' };

    return null;
  }

  private async findUserById(id: string) {
    const admin = await this.adminService.findOne(id).catch(() => null);
    if (admin) return { ...admin, type: 'admin' };

    const superAdmin = await this.superAdminService
      .findOne(id)
      .catch(() => null);
    if (superAdmin) return { ...superAdmin, type: 'superAdmin' };

    const teacher = await this.teacherService.findOne(id).catch(() => null);
    if (teacher) return { ...teacher, type: 'teacher' };

    const parent = await this.parentService.findOne(id).catch(() => null);
    if (parent) return { ...parent, type: 'parent' };

    const student = await this.studentService.findOne(id).catch(() => null);
    if (student) return { ...student, type: 'student' };

    return null;
  }

  private async updateUserPasswordByType(user: any, hashedPassword: string) {
    switch (user.type) {
      case 'admin':
        await this.adminRepository.update(user.id, {
          password: hashedPassword,
        });
        break;
      case 'superAdmin':
        await this.superAdminRepository.update(user.id, {
          password: hashedPassword,
        });
        break;
      case 'teacher':
        await this.teacherRepository.update(user.id, {
          password: hashedPassword,
        });
        break;
      case 'parent':
        await this.parentRepository.update(user.id, {
          password: hashedPassword,
        });
        break;
      case 'student':
        await this.studentRepository.update(user.id, {
          password: hashedPassword,
        });
        break;
      default:
        throw new BadRequestException('Unknown user type');
    }
  }

  async refreshToken(refreshToken: string) {
    try {
      // Verify refresh token and get user id
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      const userId = payload.sub;

      // Get user from database
      const user = await this.userRepository.findOne({
        where: { id: userId },
        select: [
          'id',
          'email',
          'firstname',
          'lastname',
          'role',
          'avatar',
          'isActive',
        ],
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Generate new tokens
      const tokens = await this.generateTokens(user);

      return {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        user: {
          id: user.id,
          email: user.email,
          firstname: user.firstname,
          lastname: user.lastname,
          role: user.role,
          avatar: user.avatar,
          isActive: user.isActive,
        },
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(userId: string) {
    // In a real production app, you might want to:
    // 1. Add the token to a blacklist
    // 2. Revoke refresh tokens
    // 3. Update user's last logout timestamp

    // For now, we'll just return a success response
    return {
      message: 'Successfully logged out',
      success: true,
    };
  }

  async registerStudent(registerStudentDto: any) {
    try {
      console.log('Registering student with data:', {
        ...registerStudentDto,
        password: '[REDACTED]',
      });

      // Validate captcha token (in a real implementation, you would verify with Cloudflare)
      // For now, we'll just check if it exists
      if (!registerStudentDto.captchaToken) {
        throw new BadRequestException('Captcha verification failed');
      }

      // Set the role to Student
      registerStudentDto.role = 'Student';

      // Create the student using the student service
      const student = await this.studentService.create(registerStudentDto);

      // Generate tokens for the new student
      const tokens = await this.generateTokens(student);

      return {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        user: student,
        message: 'Registration successful',
      };
    } catch (error) {
      console.error('Registration error:', error);
      if (error.code === '23505') {
        // PostgreSQL unique constraint violation code
        throw new BadRequestException('Email or CIN already exists');
      }
      throw new BadRequestException(`Registration failed: ${error.message}`);
    }
  }

  // Helper method to generate tokens
  async generateTokens(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      etablissementId: user.etablissementId,
    };

    console.log(
      'Generating tokens for user:',
      user.id,
      'with etablissementId:',
      user.etablissementId,
    );

    // Create access token (short-lived)
    const access_token = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_SECRET'),
      expiresIn: this.configService.get<string>('JWT_EXPIRATION', '7d'), // Increased to 7 days
    });

    console.log(
      'Access token generated, expires in:',
      this.configService.get<string>('JWT_EXPIRATION', '7d'),
    );

    // Create refresh token (long-lived)
    const refresh_token = this.jwtService.sign(payload, {
      secret: this.configService.get<string>(
        'JWT_REFRESH_SECRET',
        this.configService.get<string>('JWT_SECRET'),
      ),
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION', '7d'),
    });

    console.log(
      'Refresh token generated, expires in:',
      this.configService.get<string>('JWT_REFRESH_EXPIRATION', '7d'),
    );

    return { access_token, refresh_token };
  }
}
