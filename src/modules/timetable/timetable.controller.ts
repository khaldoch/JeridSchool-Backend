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
import { TimetableService } from './timetable.service';
import { CreateTimetableDto } from './dto/create-timetable.dto';
import { UpdateTimetableDto } from './dto/update-timetable.dto';
import { UpcomingLessonResponseDto } from './dto/upcoming-lesson-response.dto';
import { Timetable } from './entities/timetable.entity';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { Roles } from '@/auth/decorators/roles.decorator';
import { Role } from '@/auth/enums/role.enum';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';
import { Public } from '@/auth/decorators/public.decorator';

@ApiTags('Timetables')
@Controller('timetable')
@ApiBearerAuth()
export class TimetableController {
  constructor(private readonly timetableService: TimetableService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Create a new timetable' })
  @ApiResponse({
    status: 201,
    description: 'The timetable has been successfully created.',
    type: Timetable,
  })
  create(
    @Body() createTimetableDto: CreateTimetableDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log user details for debugging
    console.log('User creating timetable:', {
      id: req.user.id,
      role: req.user.role,
      etablissementId: req.user.etablissementId,
    });

    // Log the timetable data and inputData
    console.log('Creating timetable with data:', createTimetableDto.data);
    console.log(
      'Creating timetable with inputData:',
      createTimetableDto.inputData,
    );

    // Check if user has an establishment ID
    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'User must be associated with an establishment',
      );
    }

    return this.timetableService.create(
      createTimetableDto,
      req.user.id,
      req.user.etablissementId,
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get all timetables' })
  @ApiResponse({
    status: 200,
    description: 'Returns all timetables',
    type: [Timetable],
  })
  async findAll(@Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'User must be associated with an establishment',
      );
    }

    return this.timetableService.findAll(req.user.etablissementId);
  }

  @Get('etablissement')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: "Get timetable for the current user's establishment",
  })
  @ApiResponse({
    status: 200,
    description: "Returns the timetable for the current user's establishment",
    type: Timetable,
  })
  findForCurrentEtablissement(@Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log user details for debugging
    console.log('User getting timetable for current establishment:', {
      id: req.user.id,
      role: req.user.role,
      etablissementId: req.user.etablissementId,
    });

    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'User is not associated with an establishment',
      );
    }

    return this.timetableService.findByEtablissement(req.user.etablissementId);
  }

  @Get('etablissement/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN) // Only SUPER_ADMIN can specify an establishment ID
  @ApiOperation({
    summary: 'Get timetable by establishment ID (SUPER_ADMIN only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the timetable for the specified establishment',
    type: Timetable,
  })
  findByEtablissement(
    @Param('id') id: string,
    @Request() req: RequestWithUser,
  ) {
    // Log the request user info for debugging
    console.log('User in findByEtablissement:', {
      id: req.user?.id,
      role: req.user?.role,
      etablissementId: req.user?.etablissementId,
    });

    return this.timetableService.findByEtablissement(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Update timetable by ID' })
  @ApiResponse({
    status: 200,
    description: 'The timetable has been successfully updated',
    type: Timetable,
  })
  async update(
    @Param('id') id: string,
    @Body() updateTimetableDto: UpdateTimetableDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log user details for debugging
    console.log('User updating timetable:', {
      id: req.user.id,
      role: req.user.role,
      etablissementId: req.user.etablissementId,
    });

    try {
      // Get the timetable to check permissions
      const timetable = await this.timetableService.findOne(id);

      // Check if user has permission to update this timetable
      if (
        req.user.role === Role.ADMIN &&
        req.user.etablissementId !== timetable.etablissementId
      ) {
        throw new BadRequestException(
          'You can only update timetables for your own establishment',
        );
      }

      // Log the timetable data structure
      if (updateTimetableDto.data) {
        console.log('Updating timetable data structure');

        // Ensure scheduleData is properly structured
        if (
          !updateTimetableDto.data.scheduleData &&
          updateTimetableDto.data.result &&
          updateTimetableDto.data.result.scheduleData
        ) {
          console.log('Moving scheduleData from result to root level');
          updateTimetableDto.data = {
            scheduleData: updateTimetableDto.data.result.scheduleData,
          };
        }
      }

      if (updateTimetableDto.inputData) {
        console.log('Updating timetable input data structure');
      }

      // Update the timetable
      const updatedTimetable = await this.timetableService.update(
        id,
        updateTimetableDto,
        req.user.id,
      );
      console.log(`Timetable ${id} updated successfully`);

      return updatedTimetable;
    } catch (error) {
      console.error(`Error updating timetable: ${error.message}`);
      throw error;
    }
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Delete timetable by ID' })
  @ApiResponse({
    status: 200,
    description: 'The timetable has been successfully deleted',
  })
  async remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log user details for debugging
    console.log('User deleting timetable:', {
      id: req.user.id,
      role: req.user.role,
      etablissementId: req.user.etablissementId,
    });

    // Get the timetable to check permissions
    const timetable = await this.timetableService.findOne(id);

    // Check if user has permission to delete this timetable
    if (
      req.user.role === Role.ADMIN &&
      req.user.etablissementId !== timetable.etablissementId
    ) {
      throw new BadRequestException(
        'You can only delete timetables for your own establishment',
      );
    }

    return this.timetableService.remove(id);
  }

  // Public endpoint to get timetable for a specific establishment
  @Get('public/etablissement/:id')
  @Public()
  @ApiOperation({ summary: 'Get public timetable by establishment ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns the public timetable for the specified establishment',
    type: Timetable,
  })
  findPublicByEtablissement(@Param('id') id: string) {
    console.log('Public access to timetable for establishment:', id);
    return this.timetableService.findByEtablissement(id);
  }
  @Get('class-students/:className')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Get students for a specific class' })
  @ApiResponse({
    status: 200,
    description: 'Returns the list of students in the specified class',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - User not authenticated',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - User does not have the required role',
  })
  @ApiResponse({
    status: 404,
    description: 'Not Found - Class not found',
  })
  getStudentsForClass(
    @Param('className') className: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!className) {
      throw new BadRequestException('Class name is required');
    }

    return this.timetableService.getStudentsForClass(className);
  }

  @Get('teacher')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER)
  @ApiOperation({ summary: 'Get timetable for the logged-in teacher' })
  @ApiResponse({
    status: 200,
    description: 'Returns the timetable filtered for the logged-in teacher',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - User not authenticated',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - User does not have the required role',
  })
  getTimetableForTeacher(@Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (req.user.role !== Role.TEACHER) {
      throw new BadRequestException('User must be a teacher');
    }

    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'Teacher is not associated with an establishment',
      );
    }

    return this.timetableService.getTimetableForTeacher(
      req.user.id,
      req.user.etablissementId,
    );
  }

  @Get('teacher/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Get timetable for a specific teacher by ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns the timetable filtered for the specified teacher',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - User not authenticated',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - User does not have the required role',
  })
  @ApiResponse({
    status: 404,
    description: 'Not Found - Teacher not found',
  })
  getTimetableForTeacherById(
    @Param('id') teacherId: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Teachers can only view their own timetable
    if (req.user.role === Role.TEACHER && req.user.id !== teacherId) {
      throw new BadRequestException('You can only view your own timetable');
    }

    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'User is not associated with an establishment',
      );
    }

    // Log the request for debugging
    console.log('Getting timetable for teacher:', {
      teacherId,
      requestedBy: req.user.id,
      role: req.user.role,
      etablissementId: req.user.etablissementId,
    });

    return this.timetableService.getTimetableForTeacher(
      teacherId,
      req.user.etablissementId,
    );
  }

  @Get('student')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT, Role.PARENT)
  @ApiOperation({ summary: 'Get timetable for the logged-in student' })
  @ApiResponse({
    status: 200,
    description:
      "Returns the timetable filtered for the logged-in student's class",
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - User not authenticated',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - User does not have the required role',
  })
  getTimetableForStudent(@Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (req.user.role !== Role.STUDENT) {
      throw new BadRequestException('User must be a student');
    }

    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'Student is not associated with an establishment',
      );
    }

    // Get the student's timetable by their ID
    return this.timetableService.getTimetableForStudentById(
      req.user.id,
      req.user.etablissementId,
    );
  }

  @Get('student/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Get timetable for a specific student by ID' })
  @ApiResponse({
    status: 200,
    description:
      "Returns the timetable filtered for the specified student's class",
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - User not authenticated',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - User does not have the required role',
  })
  @ApiResponse({
    status: 404,
    description: 'Not Found - Student not found or has no assigned class',
  })
  getTimetableForStudentById(
    @Param('id') studentId: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'User is not associated with an establishment',
      );
    }

    // Log the request for debugging
    console.log('Getting timetable for student:', {
      studentId,
      requestedBy: req.user.id,
      role: req.user.role,
      etablissementId: req.user.etablissementId,
    });

    return this.timetableService.getTimetableForStudentById(
      studentId,
      req.user.etablissementId,
    );
  }

  @Get('upcoming-lesson')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.STUDENT, Role.PARENT)
  @ApiOperation({
    summary: 'Get upcoming lesson information for the logged-in user',
    description: 'Returns current or upcoming lesson with real-time status based on Tunisia timezone',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns upcoming lesson information with status',
    type: UpcomingLessonResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - User not authenticated',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - User does not have the required role',
  })
  async getUpcomingLesson(@Request() req: RequestWithUser): Promise<UpcomingLessonResponseDto> {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!req.user.etablissementId) {
      throw new BadRequestException('User must be associated with an establishment');
    }

    return await this.timetableService.getUpcomingLessonForUser(
      req.user.id,
      req.user.role,
      req.user.etablissementId,
    );
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get timetable by ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns the timetable',
    type: Timetable,
  })
  async findOne(@Param('id') id: string, @Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log user details for debugging
    console.log('User viewing timetable:', {
      id: req.user.id,
      role: req.user.role,
      etablissementId: req.user.etablissementId,
    });

    const timetable = await this.timetableService.findOne(id);

    // Check if user has permission to view this timetable
    if (
      req.user.role === Role.ADMIN &&
      req.user.etablissementId !== timetable.etablissementId
    ) {
      throw new BadRequestException(
        'You can only view timetables for your own establishment',
      );
    }

    return timetable;
  }

  @Get('class/:classId')
  @ApiOperation({
    summary: 'Get timetable (sessions) for a specific class by classId',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the timetable (sessions) for the specified class',
    type: 'array',
  })
  async getTimetableForClass(@Param('classId') classId: string) {
    // This will fetch all sessions for the given classId
    try {
      return await this.timetableService.getTimetableForClass(classId);
    } catch {
      // If not found or error, return empty scheduleData
      return { scheduleData: [] };
    }
  }

}
