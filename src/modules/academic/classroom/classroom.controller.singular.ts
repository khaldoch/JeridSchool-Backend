import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { ClassroomService } from './classroom.service';
import { CreateClassroomDto } from './dto/create-classroom.dto';
import { UpdateClassroomDto } from './dto/update-classroom.dto';
import { Classroom } from './entities/classroom.entity';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { Roles } from '@/auth/decorators/roles.decorator';
import { Role } from '@/auth/enums/role.enum';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';
import { Public } from '@/auth/decorators/public.decorator';

@ApiTags('Classroom')
@Controller('classroom')
@ApiBearerAuth()
export class ClassroomSingularController {
  constructor(private readonly classroomService: ClassroomService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Create a new classroom' })
  @ApiResponse({
    status: 201,
    description: 'The classroom has been successfully created.',
    type: Classroom,
  })
  create(
    @Body() createClassroomDto: CreateClassroomDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Set the creator and updater
    createClassroomDto.createdBy = req.user.id;
    createClassroomDto.updatedBy = req.user.id;

    // Log the user's role and establishment ID for debugging
    console.log('User role:', req.user.role);
    console.log('User etablissementId:', req.user.etablissementId);

    // For ADMIN role, always use their establishment ID
    if (req.user.role === Role.ADMIN) {
      // Check if the admin has an establishment ID
      if (!req.user.etablissementId) {
        console.error('Admin user has no etablissementId:', req.user);
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }

      // Override any provided etablissementId with the admin's establishment
      createClassroomDto.etablissementId = req.user.etablissementId;
      console.log(
        'Using admin etablissementId:',
        createClassroomDto.etablissementId,
      );
    } else if (req.user.role === Role.SUPER_ADMIN) {
      // For SUPER_ADMIN, use their establishment if provided and no other is specified
      if (!createClassroomDto.etablissementId) {
        // If they have etablissements in their user object, use the first one
        const etablissements = (req.user as any).etablissements || [];
        if (Array.isArray(etablissements) && etablissements.length > 0) {
          createClassroomDto.etablissementId = etablissements[0].id;
          console.log(
            'Using superadmin etablissementId from etablissements array:',
            createClassroomDto.etablissementId,
          );
        } else if (req.user.etablissementId) {
          // Use the etablissementId from the user object if available
          createClassroomDto.etablissementId = req.user.etablissementId;
          console.log(
            'Using superadmin etablissementId from user object:',
            createClassroomDto.etablissementId,
          );
        } else {
          // If no establishment ID is provided or available
          throw new BadRequestException(
            'Establishment ID is required for SuperAdmin when not associated with any establishment',
          );
        }
      }
    } else {
      // For other roles
      if (!createClassroomDto.etablissementId && !req.user.etablissementId) {
        throw new BadRequestException('Establishment ID is required');
      } else if (!createClassroomDto.etablissementId) {
        createClassroomDto.etablissementId = req.user.etablissementId;
      }
    }

    try {
      console.log('Creating classroom with data:', createClassroomDto);
      return this.classroomService.create(createClassroomDto);
    } catch (error) {
      console.error('Error creating classroom:', error);
      throw new BadRequestException(
        `Failed to create classroom: ${error.message}`,
      );
    }
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get all classrooms in the establishment' })
  @ApiResponse({
    status: 200,
    description: 'Returns all classrooms in the establishment',
    type: [Classroom],
  })
  findAll(@Request() req: RequestWithUser) {
    // For ADMIN role, only return classrooms from their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      return this.classroomService.findAll(req.user.etablissementId);
    }

    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    if (req.user.role === Role.SUPER_ADMIN) {
      if (req.user.etablissementId) {
        return this.classroomService.findAll(req.user.etablissementId);
      }

      // If they have etablissements in their user object, use the first one
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.classroomService.findAll(etablissements[0].id);
      }
    }

    // If no establishment ID is available, return all classrooms
    return this.classroomService.findAll();
  }

  @Get('etablissement')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({
    summary: "Get classrooms for the current user's establishment",
  })
  @ApiResponse({
    status: 200,
    description: "Returns the classrooms for the current user's establishment",
    type: [Classroom],
  })
  findByCurrentEtablissement(@Request() req: RequestWithUser) {
    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'User is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
      );
    }
    return this.classroomService.findByEtablissement(req.user.etablissementId);
  }

  @Get('etablissement/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN) // Only SUPER_ADMIN can specify an establishment ID
  @ApiOperation({
    summary: 'Get classrooms by establishment ID (SUPER_ADMIN only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the classrooms for the specified establishment',
    type: [Classroom],
  })
  findByEtablissement(@Param('id') id: string) {
    return this.classroomService.findByEtablissement(id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get classroom by ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns the classroom',
    type: Classroom,
  })
  async findOne(@Param('id') id: string, @Request() req: RequestWithUser) {
    // For ADMIN role, only allow access to classrooms in their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      return this.classroomService.findOne(id, req.user.etablissementId);
    }
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    else if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.classroomService.findOne(id, etablissements[0].id);
      }
    }

    // For other roles or if no establishment ID is available
    return this.classroomService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Update a classroom' })
  @ApiResponse({
    status: 200,
    description: 'The classroom has been successfully updated.',
    type: Classroom,
  })
  update(
    @Param('id') id: string,
    @Body() updateClassroomDto: UpdateClassroomDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Set the updater
    updateClassroomDto.updatedBy = req.user.id;

    // For ADMIN role, only allow updates to classrooms in their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      return this.classroomService.update(
        id,
        updateClassroomDto,
        req.user.etablissementId,
      );
    }

    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    if (req.user.role === Role.SUPER_ADMIN) {
      if (req.user.etablissementId) {
        return this.classroomService.update(
          id,
          updateClassroomDto,
          req.user.etablissementId,
        );
      }

      // If they have etablissements in their user object, use the first one
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.classroomService.update(
          id,
          updateClassroomDto,
          etablissements[0].id,
        );
      }
    }

    // If no establishment ID is available, update without establishment check
    return this.classroomService.update(id, updateClassroomDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Delete a classroom' })
  @ApiResponse({
    status: 200,
    description: 'The classroom has been successfully deleted.',
  })
  remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // For ADMIN role, only allow deletion of classrooms in their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      return this.classroomService.remove(id, req.user.etablissementId);
    }

    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    if (req.user.role === Role.SUPER_ADMIN) {
      if (req.user.etablissementId) {
        return this.classroomService.remove(id, req.user.etablissementId);
      }

      // If they have etablissements in their user object, use the first one
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.classroomService.remove(id, etablissements[0].id);
      }
    }

    // If no establishment ID is available, delete without establishment check
    return this.classroomService.remove(id);
  }

  // Public endpoint to get classrooms for a specific establishment
  @Get('public/etablissement/:id')
  @Public()
  @ApiOperation({ summary: 'Get public classrooms by establishment ID' })
  @ApiResponse({
    status: 200,
    description:
      'Returns the public classrooms for the specified establishment',
    type: [Classroom],
  })
  findPublicByEtablissement(@Param('id') id: string) {
    return this.classroomService.findByEtablissement(id);
  }
}
