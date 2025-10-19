import {
  Controller,
  Get,
  Headers,
  UnauthorizedException,
  Patch,
  Body,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiTags,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
  ApiConsumes,
} from '@nestjs/swagger';
import { AuthService } from '@/auth/auth.service'; // Import AuthService
import * as bcrypt from 'bcrypt';
import { Public } from '@/auth/decorators/public.decorator';
import { UpdateOnboardingDto } from './dto/update-onboarding.dto';
import { UpdateProfileDto, UpdateMeDto, UpdateLanguageDto } from './dto/update-profile.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';

@ApiTags('user') // Group all endpoints under the 'user' tag in Swagger
@ApiBearerAuth() // Indicate that this controller requires Bearer token authentication
@Controller('user-controller')
export class UserControllerController {
  constructor(private authService: AuthService) {} // Inject AuthService

  @Public() // Make this endpoint public (no authentication required)
  @Get(['getme', 'getMe'])
  @ApiOperation({
    summary: 'Get current user info',
    description:
      'Retrieve details of the currently authenticated user. Requires a valid JWT (access token) in the Authorization header as a Bearer token.',
  })
  @ApiResponse({
    status: 200,
    description: 'User details retrieved successfully.',
  })
  @ApiResponse({ status: 401, description: 'Invalid or missing JWT.' })
  @ApiHeader({
    name: 'Authorization',
    description: 'Bearer token for authentication. Format: "Bearer <JWT>"',
    required: true,
  })
  async getme(@Headers('authorization') authorization: string) {
    try {
      // Check if authorization header is provided
      if (!authorization) {
        throw new UnauthorizedException('Missing authorization header');
      }

      // Extract the JWT from the Authorization header
      const jwt = authorization?.split(' ')[1]; // Format: "Bearer <JWT>"
      if (!jwt) {
        throw new UnauthorizedException(
          'Invalid authorization format. Expected "Bearer <token>"',
        );
      }

      try {
        // Call the decodeJwtAndGetUser function
        const userDetails = await this.authService.decodeJwtAndGetUser(jwt);
        return userDetails;
      } catch (error) {
        throw new UnauthorizedException('Invalid or expired token');
      }
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error; // Re-throw the UnauthorizedException
      }
      throw new UnauthorizedException('Authentication failed');
    }
  }

  @Patch('updateme')
  @ApiOperation({
    summary: 'Update current user information',
    description:
      'Update the information of the currently authenticated user. All fields are optional - only provided fields will be updated. Email and role cannot be updated. Supports avatar image upload. Available for all user roles (admin, superadmin, teacher, student, parent).',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'User information updated successfully.',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'User information updated successfully' },
        user: { type: 'object', description: 'Updated user information' }
      }
    }
  })
  @ApiResponse({ status: 401, description: 'Invalid or missing JWT.' })
  @ApiResponse({ status: 400, description: 'Invalid input data.' })
  @ApiHeader({
    name: 'Authorization',
    description: 'Bearer token for authentication. Format: "Bearer <JWT>"',
    required: true,
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: diskStorage({
        destination: './uploads/avatars',
        filename: (req, file, cb) => {
          const uniqueSuffix = uuidv4();
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
          return cb(new Error('Only image files are allowed!'), false);
        }
        cb(null, true);
      },
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
      },
    }),
  )
  async updateme(
    @Headers('authorization') authorization: string,
    @Body() updateMeDto: UpdateMeDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    try {
      console.log('Authorization Header:', authorization);
      const jwt = authorization?.split(' ')[1];
      if (!jwt) {
        console.log('JWT is missing');
        throw new UnauthorizedException('Missing JWT');
      }

      const userDetails = await this.authService.decodeJwtAndGetUser(jwt);
      console.log('User Details:', userDetails);

      // Prepare update data - only include fields that are provided
      const updateData: any = {};

      // Handle basic profile fields (only if provided)
      if (updateMeDto.firstname !== undefined) {
        updateData.firstname = updateMeDto.firstname;
      }
      if (updateMeDto.lastname !== undefined) {
        updateData.lastname = updateMeDto.lastname;
      }
      if (updateMeDto.birthday !== undefined) {
        updateData.birthday = updateMeDto.birthday;
      }
      if (updateMeDto.gender !== undefined) {
        updateData.gender = updateMeDto.gender;
      }
      if (updateMeDto.cin !== undefined) {
        updateData.cin = updateMeDto.cin;
      }
      if (updateMeDto.isActive !== undefined) {
        updateData.isActive = updateMeDto.isActive;
      }
      if (updateMeDto.userOnboarding !== undefined) {
        updateData.userOnboarding = updateMeDto.userOnboarding;
      }
      if (updateMeDto.address !== undefined) {
        updateData.address = updateMeDto.address;
      }
      if (updateMeDto.phone !== undefined) {
        updateData.phone = updateMeDto.phone;
      }

      // Handle avatar upload
      if (file) {
        updateData.avatar = `/uploads/avatars/${file.filename}`;
        console.log('Avatar uploaded:', updateData.avatar);
      } else if (updateMeDto.avatar !== undefined) {
        updateData.avatar = updateMeDto.avatar;
      }

      // Handle password update (only if provided)
      if (updateMeDto.password && updateMeDto.password.trim() !== '') {
        const hashedPassword = await bcrypt.hash(updateMeDto.password, 10);
        updateData.password = hashedPassword;
        console.log('Password will be updated');
      }

      // Update user information if there's anything to update
      if (Object.keys(updateData).length > 0) {
        await this.authService.updateUserProfile(userDetails.id, updateData);
        console.log('User information updated successfully');
      } else {
        console.log('No fields to update');
      }

      // Get updated user details
      const updatedUser = await this.authService.decodeJwtAndGetUser(jwt);

      return {
        message: 'User information updated successfully',
        user: updatedUser,
      };
    } catch (error) {
      console.error('Error in updateme:', error.message);
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      // Provide more specific error messages
      if (error.message.includes('Student')) {
        throw new UnauthorizedException(`Student update failed: ${error.message}`);
      }
      if (error.message.includes('Invalid UUID')) {
        throw new UnauthorizedException(`Invalid user ID: ${error.message}`);
      }
      if (error.message.includes('not found')) {
        throw new UnauthorizedException(`User not found: ${error.message}`);
      }
      throw new UnauthorizedException(`Profile update failed: ${error.message}`);
    }
  }

  @Get('getlanguage')
  @ApiOperation({
    summary: 'Get current user language',
    description:
      'Retrieve the two-letter language code (e.g., EN) of the currently authenticated user. Requires a valid JWT.',
  })
  @ApiResponse({ status: 200, description: 'Language retrieved successfully.' })
  @ApiResponse({ status: 401, description: 'Invalid or missing JWT.' })
  @ApiHeader({
    name: 'Authorization',
    description: 'Bearer token for authentication. Format: "Bearer <JWT>"',
    required: true,
  })
  async getLanguage(@Headers('authorization') authorization: string) {
    if (!authorization) throw new UnauthorizedException('Missing authorization header');
    const jwt = authorization?.split(' ')[1];
    if (!jwt) throw new UnauthorizedException('Invalid authorization format. Expected "Bearer <token>"');
    const user = await this.authService.decodeJwtAndGetUser(jwt);
    return { language: user.language ?? 'XX' };
  }

  @Patch('updatelanguage')
  @ApiOperation({
    summary: 'Update current user language',
    description:
      'Update only the two-letter language code of the currently authenticated user. Requires a valid JWT. Accepts values like EN, FR, AR, etc. Default is XX.',
  })
  @ApiResponse({ status: 200, description: 'Language updated successfully.' })
  @ApiResponse({ status: 401, description: 'Invalid or missing JWT.' })
  @ApiResponse({ status: 400, description: 'Invalid input data.' })
  @ApiHeader({
    name: 'Authorization',
    description: 'Bearer token for authentication. Format: "Bearer <JWT>"',
    required: true,
  })
  async updateLanguage(
    @Headers('authorization') authorization: string,
    @Body() body: UpdateLanguageDto,
  ) {
    try {
      const jwt = authorization?.split(' ')[1];
      if (!jwt) throw new UnauthorizedException('Missing JWT');
      const user = await this.authService.decodeJwtAndGetUser(jwt);
      await this.authService.updateUserLanguage(user.id, body.language);
      const updated = await this.authService.decodeJwtAndGetUser(jwt);
      return { message: 'Language updated successfully', language: updated.language };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException(`Language update failed: ${error.message}`);
    }
  }

  @Patch('update-onboarding')
  @ApiOperation({
    summary: 'Update user onboarding status',
    description:
      'Update the onboarding status of the currently authenticated user. Requires a valid JWT (access token) in the Authorization header as a Bearer token.',
  })
  @ApiResponse({
    status: 200,
    description: 'Onboarding status updated successfully.',
  })
  @ApiResponse({ status: 401, description: 'Invalid or missing JWT.' })
  @ApiHeader({
    name: 'Authorization',
    description: 'Bearer token for authentication. Format: "Bearer <JWT>"',
    required: true,
  })
  async updateOnboarding(
    @Headers('authorization') authorization: string,
    @Body() updateOnboardingDto: UpdateOnboardingDto,
  ) {
    try {
      console.log('Authorization Header:', authorization);
      const jwt = authorization?.split(' ')[1];
      if (!jwt) {
        console.log('JWT is missing');
        throw new UnauthorizedException('Missing JWT');
      }

      const userDetails = await this.authService.decodeJwtAndGetUser(jwt);
      console.log('User Details:', userDetails);

      await this.authService.updateUserOnboarding(
        userDetails.id,
        updateOnboardingDto.userOnboarding,
      );
      console.log('Onboarding status updated successfully');

      return {
        message: 'Onboarding status updated successfully',
        userOnboarding: updateOnboardingDto.userOnboarding,
      };
    } catch (error) {
      console.error('Error in updateOnboarding:', error.message);
      throw new UnauthorizedException('Invalid JWT or update failed');
    }
  }

  @Patch('updateprofile')
  @ApiOperation({
    summary: 'Update current user profile information',
    description:
      'Update the profile information of the currently authenticated user. All fields are optional - only provided fields will be updated. Email and role cannot be updated. Supports avatar image upload. Available for all user roles (admin, superadmin, teacher, student, parent).',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'User profile updated successfully.',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'User profile updated successfully' },
        user: { type: 'object', description: 'Updated user information' }
      }
    }
  })
  @ApiResponse({ status: 401, description: 'Invalid or missing JWT.' })
  @ApiResponse({ status: 400, description: 'Invalid input data.' })
  @ApiHeader({
    name: 'Authorization',
    description: 'Bearer token for authentication. Format: "Bearer <JWT>"',
    required: true,
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: diskStorage({
        destination: './uploads/avatars',
        filename: (req, file, cb) => {
          const uniqueSuffix = uuidv4();
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
          return cb(new Error('Only image files are allowed!'), false);
        }
        cb(null, true);
      },
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
      },
    }),
  )
  async updateProfile(
    @Headers('authorization') authorization: string,
    @Body() updateMeDto: UpdateMeDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    try {
      console.log('Authorization Header:', authorization);
      const jwt = authorization?.split(' ')[1];
      if (!jwt) {
        console.log('JWT is missing');
        throw new UnauthorizedException('Missing JWT');
      }

      const userDetails = await this.authService.decodeJwtAndGetUser(jwt);
      console.log('User Details:', userDetails);

      // Prepare update data - only include fields that are provided
      const updateData: any = {};

      // Handle basic profile fields (only if provided)
      if (updateMeDto.firstname !== undefined) {
        updateData.firstname = updateMeDto.firstname;
      }
      if (updateMeDto.lastname !== undefined) {
        updateData.lastname = updateMeDto.lastname;
      }
      if (updateMeDto.birthday !== undefined) {
        updateData.birthday = updateMeDto.birthday;
      }
      if (updateMeDto.gender !== undefined) {
        updateData.gender = updateMeDto.gender;
      }
      if (updateMeDto.cin !== undefined) {
        updateData.cin = updateMeDto.cin;
      }
      if (updateMeDto.isActive !== undefined) {
        updateData.isActive = updateMeDto.isActive;
      }
      if (updateMeDto.userOnboarding !== undefined) {
        updateData.userOnboarding = updateMeDto.userOnboarding;
      }
      if (updateMeDto.address !== undefined) {
        updateData.address = updateMeDto.address;
      }
      if (updateMeDto.phone !== undefined) {
        updateData.phone = updateMeDto.phone;
      }

      // Handle avatar upload
      if (file) {
        updateData.avatar = `/uploads/avatars/${file.filename}`;
        console.log('Avatar uploaded:', updateData.avatar);
      } else if (updateMeDto.avatar !== undefined) {
        updateData.avatar = updateMeDto.avatar;
      }

      // Handle password update (only if provided)
      if (updateMeDto.password && updateMeDto.password.trim() !== '') {
        const hashedPassword = await bcrypt.hash(updateMeDto.password, 10);
        updateData.password = hashedPassword;
        console.log('Password will be updated');
      }

      // Update user information if there's anything to update
      if (Object.keys(updateData).length > 0) {
        await this.authService.updateUserProfile(userDetails.id, updateData);
        console.log('User profile updated successfully');
      } else {
        console.log('No fields to update');
      }

      // Get updated user details
      const updatedUser = await this.authService.decodeJwtAndGetUser(jwt);

      return {
        message: 'User profile updated successfully',
        user: updatedUser,
      };
    } catch (error) {
      console.error('Error in updateProfile:', error.message);
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      // Provide more specific error messages
      if (error.message.includes('Student')) {
        throw new UnauthorizedException(`Student update failed: ${error.message}`);
      }
      if (error.message.includes('Invalid UUID')) {
        throw new UnauthorizedException(`Invalid user ID: ${error.message}`);
      }
      if (error.message.includes('not found')) {
        throw new UnauthorizedException(`User not found: ${error.message}`);
      }
      throw new UnauthorizedException(`Profile update failed: ${error.message}`);
    }
  }
}
