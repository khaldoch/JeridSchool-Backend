import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UnauthorizedException,
  Request,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { TeacherService } from './teacher.service';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { UpdateTeacherDto } from './dto/update-teacher.dto';
import { Teacher } from './entities/teacher.entity';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { AuthGuard } from '@nestjs/passport';
import { Role } from '@/auth/enums/role.enum';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';
import { ActivityLoggerService } from '@/modules/dashboard/activity-logger.service';
import { ActivityType } from '@/modules/dashboard/entities/activity-log.entity';

/**
 * @controller TeacherController
 * @description Controller responsible for handling HTTP requests related to teacher management
 *
 * This controller provides endpoints for:
 * - Creating new teachers
 * - Retrieving teacher information
 * - Updating teacher details
 * - Deleting teachers
 *
 * All endpoints are protected by JWT authentication and role-based authorization
 */
@UseGuards(AuthGuard('jwt'), RolesGuard)
@ApiTags('Teacher')
@Controller('teacher')
export class TeacherController {
  constructor(
    private readonly teacherService: TeacherService,
    private readonly activityLoggerService: ActivityLoggerService,
  ) {}

  /**
   * Creates a new teacher
   *
   * @route POST /teacher
   * @access Public
   *
   * @param {CreateTeacherDto} createTeacherDto - The teacher data to create
   * @returns {Promise<Teacher>} The created teacher entity
   *
   * @swagger
   * @summary Create a new teacher
   * @response 201 - Teacher created successfully
   */
  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a new teacher' })
  @ApiResponse({
    status: 201,
    description: 'Teacher created successfully',
    type: Teacher,
  })
  create(
    @Body() createTeacherDto: CreateTeacherDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    createTeacherDto.createdBy = req.user.id;

    // For ADMIN role, always use their establishment ID
    if (req.user.role === Role.ADMIN) {
      // Check if the admin has an establishment ID
      if (!req.user.etablissementId) {
        console.error('Admin user has no etablissementId:', req.user);
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }

      // Override any provided establishmentId with the admin's establishment
      createTeacherDto.establishmentId = req.user.etablissementId;
      console.log(
        'Using admin etablissementId for teacher creation:',
        createTeacherDto.establishmentId,
      );
    }

    return this.teacherService.create(createTeacherDto).then((teacher) => {
      // Log the activity
      this.activityLoggerService.logCreation(
        ActivityType.TEACHER,
        teacher.id,
        `${teacher.firstname} ${teacher.lastname}`,
        req.user.id,
        `${req.user.firstname} ${req.user.lastname}`,
        req.user.role,
        createTeacherDto.establishmentId,
      );
      return teacher;
    });
  }

  /**
   * Retrieves all teachers
   *
   * @route GET /teacher
   * @access Admin only
   *
   * @returns {Promise<Teacher[]>} Array of teacher entities
   *
   * @swagger
   * @summary Get all teachers
   * @response 200 - List of teachers retrieved successfully
   */
  @Get()
  @ApiOperation({ summary: 'Get all teachers in the establishment' })
  @ApiResponse({
    status: 200,
    description: 'List of teachers in the establishment',
    type: [Teacher],
  })
  @Roles(Role.ADMIN)
  findAll(@Request() req: RequestWithUser) {
    // For ADMIN role, only return teachers from their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      return this.teacherService.findAll(req.user.etablissementId);
    }
    // For SUPER_ADMIN, check if they have an etablissementId in the request
    else if (req.user.role === Role.SUPER_ADMIN) {
      // If they have etablissements in their user object, use the first one
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.teacherService.findAll(etablissements[0].id);
      }
      // If no establishment is specified, return all teachers (but warn in logs)
      console.warn(
        'SuperAdmin requesting all teachers without specifying an establishment',
      );
      return this.teacherService.findAll();
    }

    // Fallback (should not happen due to roles guard)
    return this.teacherService.findAll();
  }

  /**
   * Retrieves a specific teacher by ID
   *
   * @route GET /teacher/:id
   * @access Admin only
   *
   * @param {string} id - The ID of the teacher to retrieve
   * @returns {Promise<Teacher>} The requested teacher entity
   *
   * @swagger
   * @summary Get a teacher by ID
   * @response 200 - Teacher details retrieved successfully
   * @response 404 - Teacher not found
   */
  @Get(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get a teacher by ID' })
  @ApiResponse({
    status: 200,
    description: 'The teacher details',
    type: Teacher,
  })
  @ApiResponse({ status: 404, description: 'Teacher not found' })
  findOne(@Param('id') id: string, @Request() req: RequestWithUser) {
    // For ADMIN role, only allow access to teachers in their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      return this.teacherService.findOne(id, req.user.etablissementId);
    }
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    else if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.teacherService.findOne(id, etablissements[0].id);
      }
    }

    return this.teacherService.findOne(id);
  }

  /**
   * Updates a teacher's information
   *
   * @route PATCH /teacher/:id
   * @access Admin and Teacher
   *
   * @param {string} id - The ID of the teacher to update
   * @param {UpdateTeacherDto} updateTeacherDto - The updated teacher data
   * @returns {Promise<Teacher>} The updated teacher entity
   *
   * @swagger
   * @summary Update a teacher
   * @response 200 - Teacher updated successfully
   * @response 404 - Teacher not found
   */
  @Patch(':id')
  @Roles(Role.ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Update a teacher' })
  @ApiResponse({
    status: 200,
    description: 'Teacher updated successfully',
    type: Teacher,
  })
  @ApiResponse({ status: 404, description: 'Teacher not found' })
  update(
    @Param('id') id: string,
    @Body() updateTeacherDto: UpdateTeacherDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // For ADMIN role, only allow updates to teachers in their establishment
    let etablissementId: string | undefined;

    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      etablissementId = req.user.etablissementId;
      updateTeacherDto.establishmentId = etablissementId;
    }
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    else if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
        if (!updateTeacherDto.establishmentId) {
          updateTeacherDto.establishmentId = etablissementId;
        }
      }
    }

    updateTeacherDto.updatedBy = req.user.id;
    return this.teacherService
      .update(id, updateTeacherDto, etablissementId)
      .then((teacher) => {
        // Log the activity
        this.activityLoggerService.logUpdate(
          ActivityType.TEACHER,
          teacher.id,
          `${teacher.firstname} ${teacher.lastname}`,
          req.user.id,
          `${req.user.firstname} ${req.user.lastname}`,
          req.user.role,
          teacher.etablissementId,
        );
        return teacher;
      });
  }

  /**
   * Removes a teacher from the system
   *
   * @route DELETE /teacher/:id
   * @access Admin only
   *
   * @param {string} id - The ID of the teacher to delete
   * @returns {Promise<void>}
   *
   * @swagger
   * @summary Delete a teacher
   * @response 200 - Teacher deleted successfully
   * @response 404 - Teacher not found
   */
  @Roles(Role.ADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a teacher' })
  @ApiResponse({ status: 200, description: 'Teacher deleted successfully' })
  @ApiResponse({ status: 404, description: 'Teacher not found' })
  remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    // For ADMIN role, only allow deletion of teachers in their establishment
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

    // First get the teacher to log their information
    return this.teacherService.findOne(id, etablissementId).then((teacher) => {
      if (teacher) {
        // Log the activity before deletion
        this.activityLoggerService.logDeletion(
          ActivityType.TEACHER,
          teacher.id,
          `${teacher.firstname} ${teacher.lastname}`,
          req.user.id,
          `${req.user.firstname} ${req.user.lastname}`,
          req.user.role,
          teacher.etablissementId,
        );
      }

      // Now delete the teacher
      return this.teacherService.remove(id, etablissementId);
    });
  }

  /**
   * Search for teachers by name
   *
   * @route GET /teacher/search-by-name
   * @access Parent, Student
   *
   * @returns {Promise<Teacher[]>} Array of matching teachers
   */
  @Get('search-by-name')
  @Roles(Role.ADMIN, Role.PARENT)
  @ApiOperation({ summary: 'Search for teachers by name' })
  @ApiResponse({
    status: 200,
    description: 'List of matching teachers',
    type: [Teacher],
  })
  async searchByName(@Query('term') term: string) {
    console.log(`GET /teacher/search-by-name called with term: ${term}`);
    if (!term || term.trim() === '') {
      return []; // Return empty array for invalid input
    }
    const teachers = await this.teacherService.searchByName(term);
    console.log('Search results:', teachers);
    return teachers;
  }
}
