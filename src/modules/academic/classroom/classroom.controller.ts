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

@ApiTags('Classrooms')
@Controller('classrooms')
@ApiBearerAuth()
export class ClassroomController {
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
        } else {
          // If no establishment ID is provided or available
          throw new BadRequestException(
            'Establishment ID is required for SuperAdmin when not associated with any establishment',
          );
        }
      }
    } else {
      // For other roles
      if (!createClassroomDto.etablissementId) {
        throw new BadRequestException('Establishment ID is required');
      }
    }

    return this.classroomService.create(createClassroomDto);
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
    // For SUPER_ADMIN, check if they have an etablissementId in the request
    else if (req.user.role === Role.SUPER_ADMIN) {
      // If they have etablissements in their user object, use the first one
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.classroomService.findAll(etablissements[0].id);
      }
      // If no establishment is specified, return all classrooms (but warn in logs)
      console.warn(
        'SuperAdmin requesting all classrooms without specifying an establishment',
      );
      return this.classroomService.findAll();
    }

    // Fallback (should not happen due to roles guard)
    return this.classroomService.findAll();
  }

  @Get('etablissement')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: "Get classrooms for the current user's establishment",
  })
  @ApiResponse({
    status: 200,
    description: "Returns the classrooms for the current user's establishment",
    type: [Classroom],
  })
  findForCurrentEtablissement(@Request() req: RequestWithUser) {
    if (!req.user || !req.user.etablissementId) {
      throw new UnauthorizedException(
        'User not authenticated or not associated with an establishment',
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

    return this.classroomService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Update classroom by ID' })
  @ApiResponse({
    status: 200,
    description: 'The classroom has been successfully updated',
    type: Classroom,
  })
  async update(
    @Param('id') id: string,
    @Body() updateClassroomDto: UpdateClassroomDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // For ADMIN role, only allow updates to classrooms in their establishment
    let etablissementId: string | undefined;

    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      etablissementId = req.user.etablissementId;

      // Ensure the establishment ID is set to the admin's establishment
      updateClassroomDto.etablissementId = req.user.etablissementId;
    }
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    else if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
        if (!updateClassroomDto.etablissementId) {
          updateClassroomDto.etablissementId = etablissementId;
        }
      }
    }

    // Set the updater
    updateClassroomDto.updatedBy = req.user.id;

    return this.classroomService.update(
      id,
      updateClassroomDto,
      etablissementId,
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Delete classroom by ID' })
  @ApiResponse({
    status: 200,
    description: 'The classroom has been successfully deleted',
  })
  async remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    // For ADMIN role, only allow deletion of classrooms in their establishment
    let etablissementId: string | undefined;

    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      etablissementId = req.user.etablissementId;
    }
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    else if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
      }
    }

    return this.classroomService.remove(id, etablissementId);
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
