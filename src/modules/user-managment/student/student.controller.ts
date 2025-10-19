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
  Query,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { StudentService } from './student.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { Student } from './entities/student.entity';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { AuthGuard } from '@nestjs/passport';
import { Role } from '@/auth/enums/role.enum';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@ApiTags('Students')
@Controller('student')
export class StudentController {
  constructor(private readonly studentService: StudentService) {}

  @Get('search-by-name')
  @Roles(Role.ADMIN, Role.TEACHER)
  @ApiOperation({
    summary: 'Search for students by name within the establishment',
  })
  @ApiQuery({ name: 'term', required: true, description: 'Search term' })
  async searchUsers(
    @Query('term') term: string,
    @Request() req: RequestWithUser,
  ) {
    console.log(`GET /student/search-by-name called with term: ${term}`); // Debug log
    if (!term || term.trim() === '') {
      return []; // Return empty array for invalid input
    }

    let etablissementId: string | undefined;

    // For ADMIN and TEACHER roles, only search within their establishment
    if (req.user.role === Role.ADMIN || req.user.role === Role.TEACHER) {
      if (!req.user.etablissementId) {
        console.error(
          `${req.user.role} user has no etablissementId:`,
          req.user,
        );
        throw new BadRequestException(
          `${req.user.role} user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.`,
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

    const students = await this.studentService.searchByName(
      term,
      etablissementId,
    );
    console.log('Search results:', students); // Debug the results
    return students;
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.TEACHER, Role.STUDENT, Role.PARENT)
  @ApiOperation({ summary: 'Get a student by id' })
  @ApiParam({
    name: 'id',
    description: 'Student ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Return the student',
    type: Student,
  })
  @ApiResponse({ status: 404, description: 'Student not found' })
  @ApiResponse({ status: 400, description: 'Invalid UUID' })
  async findOne(@Param('id') id: string, @Request() req: RequestWithUser) {
    console.log(`GET /student/:id called with id: ${id}`); // Debug log

    // If the user is a student, they can only access their own data
    if (req.user && req.user.role === Role.STUDENT) {
      console.log(
        'Student accessing data, user ID:',
        req.user.id,
        'requested ID:',
        id,
      );

      // Check if the student is trying to access their own data
      if (req.user.id !== id) {
        throw new UnauthorizedException(
          'Students can only access their own data',
        );
      }
    }

    // If the user is a parent, they can only access their own children's data
    if (req.user && req.user.role === Role.PARENT) {
      // Fetch the student with parent relation
      const student = await this.studentService.findOneWithParent(id);
      if (!student) {
        throw new UnauthorizedException('Student not found');
      }
      if (!student.parent || student.parent.id !== req.user.id) {
        throw new UnauthorizedException(
          'Parents can only access their own children',
        );
      }
      return student;
    }

    // If the user is an admin or teacher, they can only access students in their establishment
    if (
      req.user &&
      (req.user.role === Role.ADMIN || req.user.role === Role.TEACHER)
    ) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          `${req.user.role} user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.`,
        );
      }

      const student = await this.studentService.findOne(id);

      // Check if the student belongs to the admin's establishment
      if (student.etablissementId !== req.user.etablissementId) {
        throw new UnauthorizedException(
          `You can only access students in your own establishment`,
        );
      }

      return student;
    }

    // For SUPER_ADMIN or other roles
    return this.studentService.findOne(id);
  }

  @Roles(Role.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a new student' })
  @ApiBody({ type: CreateStudentDto })
  @ApiResponse({
    status: 201,
    description: 'Student successfully created',
    type: Student,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request or validation error',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        error: { type: 'string', example: 'Bad Request' },
        message: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              field: { type: 'string', example: 'cin' },
              message: {
                type: 'string',
                example: 'Student with this cin already exists',
              },
            },
          },
        },
      },
    },
  })
  create(
    @Body() createStudentDto: CreateStudentDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log user details for debugging
    console.log('User creating student:', {
      id: req.user.id,
      role: req.user.role,
      etablissementId: req.user.etablissementId,
    });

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
      createStudentDto.etablissementId = req.user.etablissementId;
      console.log(
        'Using admin etablissementId for student creation:',
        createStudentDto.etablissementId,
      );
    } else if (req.user.role === Role.SUPER_ADMIN) {
      // If etablissementId is not set, and user is SuperAdmin, select first from etablissements
      let etablissementId = createStudentDto.etablissementId;
      if (!etablissementId) {
        const etablissements = (req.user as any).etablissements || [];
        if (Array.isArray(etablissements) && etablissements.length > 0) {
          etablissementId = etablissements[0].id;
          console.log(
            'Selected etablissementId from SuperAdmin etablissements:',
            etablissementId,
          );
        } else {
          console.error('No etablissements found for SuperAdmin in req.user');
          throw new BadRequestException(
            'SuperAdmin has no associated etablissements. Please create an establishment first.',
          );
        }
      }

      if (!etablissementId) {
        console.error('No etablissementId set for student creation:', req.user);
        throw new BadRequestException(
          'No etablissementId set for student creation. Please create an establishment first.',
        );
      }

      console.log(
        'Setting etablissementId for student creation:',
        etablissementId,
      );
      createStudentDto.etablissementId = etablissementId;
    }

    createStudentDto.createdBy = req.user.id;
    return this.studentService.create(createStudentDto);
  }

  @Get('profile')
  @Roles(Role.STUDENT)
  @ApiOperation({ summary: 'Get current student profile' })
  @ApiResponse({
    status: 200,
    description: 'Return the current student profile',
    type: Student,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfile(@Request() req: RequestWithUser) {
    if (!req.user || req.user.role !== Role.STUDENT) {
      throw new UnauthorizedException('Only students can access this endpoint');
    }

    console.log('Student accessing profile, user ID:', req.user.id);
    return this.studentService.findOne(req.user.id);
  }

  @Get()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get all students in the establishment' })
  @ApiResponse({
    status: 200,
    description: 'Return all students in the establishment',
    type: [Student],
  })
  findAll(@Request() req: RequestWithUser) {
    // For ADMIN role, only return students from their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      return this.studentService.findAll(req.user.etablissementId);
    }
    // For SUPER_ADMIN, check if they have an etablissementId in the request
    else if (req.user.role === Role.SUPER_ADMIN) {
      // If they have etablissements in their user object, use the first one
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.studentService.findAll(etablissements[0].id);
      }
      // If no establishment is specified, return all students (but warn in logs)
      console.warn(
        'SuperAdmin requesting all students without specifying an establishment',
      );
      return this.studentService.findAll();
    }

    // Fallback (should not happen due to roles guard)
    return this.studentService.findAll();
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.STUDENT)
  @ApiOperation({ summary: 'Update a student' })
  @ApiParam({
    name: 'id',
    description: 'Student ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateStudentDto })
  @ApiResponse({
    status: 200,
    description: 'Student successfully updated',
    type: Student,
  })
  @ApiResponse({ status: 404, description: 'Student not found' })
  @ApiResponse({
    status: 400,
    description: 'Bad request or validation error',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        error: { type: 'string', example: 'Bad Request' },
        message: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              field: { type: 'string', example: 'cin' },
              message: {
                type: 'string',
                example: 'Student with this cin already exists',
              },
            },
          },
        },
      },
    },
  })
  async update(
    @Param('id') id: string,
    @Body() updateStudentDto: UpdateStudentDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // If the user is a student, they can only update their own data
    if (req.user.role === Role.STUDENT) {
      console.log(
        'Student updating data, user ID:',
        req.user.id,
        'requested ID:',
        id,
      );

      // Check if the student is trying to update their own data
      if (req.user.id !== id) {
        throw new UnauthorizedException(
          'Students can only update their own data',
        );
      }

      // Restrict what fields a student can update
      const allowedFields = ['avatar', 'email', 'password'];
      const attemptedFields = Object.keys(updateStudentDto);

      for (const field of attemptedFields) {
        if (!allowedFields.includes(field)) {
          delete updateStudentDto[field];
        }
      }
    }
    // For ADMIN role, always use their establishment ID
    else if (req.user.role === Role.ADMIN) {
      // Check if the admin has an establishment ID
      if (!req.user.etablissementId) {
        console.error('Admin user has no etablissementId:', req.user);
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }

      // Get the student first to check if it belongs to the admin's establishment
      const student = await this.studentService.findOne(id);

      // Check if the student belongs to the admin's establishment
      if (student.etablissementId !== req.user.etablissementId) {
        throw new UnauthorizedException(
          'You can only update students in your own establishment',
        );
      }

      // Override any provided etablissementId with the admin's establishment
      updateStudentDto.etablissementId = req.user.etablissementId;
      console.log(
        'Using admin etablissementId for student update:',
        updateStudentDto.etablissementId,
      );
    } else if (req.user.role === Role.SUPER_ADMIN) {
      // For SUPER_ADMIN, check if they're trying to change the establishment
      if (updateStudentDto.etablissementId) {
        // Verify the establishment exists (this will be done in the service)
        console.log(
          'SuperAdmin updating student with new etablissementId:',
          updateStudentDto.etablissementId,
        );
      } else {
        // If no establishment is specified, use the first one from their list
        const etablissements = (req.user as any).etablissements || [];
        if (Array.isArray(etablissements) && etablissements.length > 0) {
          updateStudentDto.etablissementId = etablissements[0].id;
          console.log(
            'Selected etablissementId from SuperAdmin etablissements for update:',
            updateStudentDto.etablissementId,
          );
        }
      }
    }

    updateStudentDto.updatedBy = req.user.id;
    return this.studentService.update(id, updateStudentDto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete a student' })
  @ApiParam({
    name: 'id',
    description: 'Student ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, description: 'Student successfully deleted' })
  @ApiResponse({ status: 404, description: 'Student not found' })
  async remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    // Check if the admin has an establishment ID
    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
      );
    }

    // Get the student first to check if it belongs to the admin's establishment
    const student = await this.studentService.findOne(id);

    // Check if the student belongs to the admin's establishment
    if (student.etablissementId !== req.user.etablissementId) {
      throw new UnauthorizedException(
        'You can only delete students in your own establishment',
      );
    }

    // Pass the user information for activity logging
    return this.studentService.remove(
      id,
      req.user.id,
      `${req.user.firstname || ''} ${req.user.lastname || ''}`.trim() ||
        'Admin User',
      req.user.role || 'Admin', // Pass the user's role
    );
  }
}
