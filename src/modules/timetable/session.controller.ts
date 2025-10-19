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
  Query,
  UnauthorizedException,
  BadRequestException,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { SessionService } from './session.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { TeacherAbsenceDto } from './dto/teacher-absence.dto';
import { Session, SessionStatus } from './entities/session.entity';
import { SessionSchedulerService } from './session-scheduler.service';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { Roles } from '@/auth/decorators/roles.decorator';
import { Role } from '@/auth/enums/role.enum';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';

@ApiTags('Sessions')
@Controller('sessions')
@ApiBearerAuth()
export class SessionController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly sessionSchedulerService: SessionSchedulerService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Create a new session' })
  @ApiResponse({
    status: 201,
    description: 'The session has been successfully created.',
    type: Session,
  })
  create(
    @Body() createSessionDto: CreateSessionDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Set the creator and etablissementId from the authenticated user
    createSessionDto.createdBy = req.user.id;
    createSessionDto.etablissementId = req.user.etablissementId;

    // Validate that etablissementId exists
    if (!createSessionDto.etablissementId) {
      throw new BadRequestException(
        'User must be associated with an establishment to create sessions',
      );
    }

    return this.sessionService.create(
      createSessionDto,
      req.user.etablissementId,
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Get all sessions for the current teacher' })
  @ApiResponse({
    status: 200,
    description: 'Returns all sessions for the current teacher',
    type: [Session],
  })
  findAll(@Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (req.user.role === Role.TEACHER) {
      return this.sessionService.findByTeacher(
        req.user.id,
        req.user.etablissementId,
      );
    } else {
      // For admins, return all sessions for their etablissement
      return this.sessionService.findAll(req.user.etablissementId);
    }
  }

  @Get('status/:status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary:
      'Get sessions by status for the current teacher or all sessions for admin',
  })
  @ApiParam({
    name: 'status',
    enum: SessionStatus,
    description:
      'Session status (null, ongoing, reported, not_reported, canceled)',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns sessions with the specified status',
    type: [Session],
  })
  findByStatus(
    @Param('status') status: SessionStatus,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // If user is an admin, get all sessions with the specified status
    if (req.user.role === Role.ADMIN) {
      return this.sessionService.findByStatus(status, req.user.etablissementId);
    }

    // For teachers, get only their sessions
    return this.sessionService.findByTeacherAndStatus(
      req.user.id,
      status,
      req.user.etablissementId,
    );
  }

  @Get('current')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER)
  @ApiOperation({
    summary: 'Get current active session for the logged-in teacher',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the current active session or null if none is active',
    type: Session,
  })
  getCurrentSession(@Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.sessionService.findCurrentSessionForTeacher(
      req.user.id,
      req.user.etablissementId,
    );
  }

  @Get('date/:date')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER)
  @ApiOperation({
    summary: 'Get sessions for a specific date for the current teacher',
  })
  @ApiParam({
    name: 'date',
    description: 'Date in YYYY-MM-DD format',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns sessions for the specified date',
    type: [Session],
  })
  findByDate(
    @Param('date') dateString: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
    }

    return this.sessionService.findByTeacherAndDate(
      req.user.id,
      date,
      req.user.etablissementId,
    );
  }

  @Get('date-range')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER)
  @ApiOperation({
    summary: 'Get sessions for a date range for the current teacher',
  })
  @ApiQuery({
    name: 'startDate',
    description: 'Start date in YYYY-MM-DD format',
    required: true,
  })
  @ApiQuery({
    name: 'endDate',
    description: 'End date in YYYY-MM-DD format',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Returns sessions for the specified date range',
    type: [Session],
  })
  findByDateRange(
    @Query('startDate') startDateString: string,
    @Query('endDate') endDateString: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    const startDate = new Date(startDateString);
    const endDate = new Date(endDateString);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
    }

    return this.sessionService.findByTeacherAndDateRange(
      req.user.id,
      startDate,
      endDate,
      req.user.etablissementId,
    );
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN, Role.STUDENT, Role.PARENT)
  @ApiOperation({ summary: 'Get a session by ID' })
  @ApiParam({
    name: 'id',
    description: 'Session ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the session',
    type: Session,
  })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    return this.sessionService.findOne(id, req.user.etablissementId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Update a session' })
  @ApiParam({
    name: 'id',
    description: 'Session ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the updated session',
    type: Session,
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateSessionDto: UpdateSessionDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Set the updater
    updateSessionDto.updatedBy = req.user.id;

    return this.sessionService.update(
      id,
      updateSessionDto,
      req.user.etablissementId,
    );
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Update a session status' })
  @ApiParam({
    name: 'id',
    description: 'Session ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the updated session',
    type: Session,
  })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: SessionStatus,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.sessionService.updateStatus(
      id,
      status,
      req.user.id,
      req.user.etablissementId,
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete a session' })
  @ApiParam({
    name: 'id',
    description: 'Session ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Session successfully deleted',
  })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    return this.sessionService.remove(id, req.user.etablissementId);
  }

  @Post('generate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Generate sessions from timetable for a date range',
  })
  @ApiQuery({
    name: 'startDate',
    description: 'Start date in YYYY-MM-DD format',
    required: true,
  })
  @ApiQuery({
    name: 'endDate',
    description: 'End date in YYYY-MM-DD format',
    required: true,
  })
  @ApiResponse({
    status: 201,
    description: 'Sessions successfully generated',
    type: [Session],
  })
  generateSessions(
    @Query('startDate') startDateString: string,
    @Query('endDate') endDateString: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    const startDate = new Date(startDateString);
    const endDate = new Date(endDateString);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
    }

    const teacherId = req.user.role === Role.TEACHER ? req.user.id : null;

    if (!teacherId && req.user.role !== Role.ADMIN) {
      throw new BadRequestException('Teacher ID is required');
    }

    return this.sessionService.generateSessionsFromTimetable(
      teacherId || req.body.teacherId,
      startDate,
      endDate,
      req.user.id,
      req.user.etablissementId,
    );
  }

  @Post('generate-all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary:
      'Generate sessions from timetable for all teachers in a date range',
  })
  @ApiResponse({
    status: 201,
    description: 'Sessions generated successfully',
    type: [Session],
  })
  generateSessionsForAllTeachers(
    @Body()
    generateSessionsDto: {
      timetableId: string;
      startDate: string;
      endDate: string;
      useTeacherNames?: boolean;
    },
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    const {
      timetableId,
      startDate: startDateString,
      endDate: endDateString,
      useTeacherNames,
    } = generateSessionsDto;

    if (!timetableId) {
      throw new BadRequestException('Timetable ID is required');
    }

    const startDate = new Date(startDateString);
    const endDate = new Date(endDateString);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
    }

    // Log whether we're using teacher names
    console.log(
      `Using teacher names instead of IDs: ${useTeacherNames === true}`,
    );

    try {
      return this.sessionService.generateSessionsFromTimetableForAllTeachers(
        timetableId,
        startDate,
        endDate,
        req.user.id,
        useTeacherNames === true,
        req.user.etablissementId,
      );
    } catch (error) {
      console.error('Error generating sessions:', error);
      throw new BadRequestException(
        `Failed to generate sessions: ${error.message}`,
      );
    }
  }

  // Endpoints for students and parents
  @Get('class/:classId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT, Role.PARENT, Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Get sessions for a specific class' })
  @ApiParam({
    name: 'classId',
    description: 'Class ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns sessions for the specified class',
    type: [Session],
  })
  findByClass(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    return this.sessionService.findByClassId(classId, req.user.etablissementId);
  }

  @Get('class/:classId/date-range')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT, Role.PARENT, Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Get sessions for a specific class in a date range',
  })
  @ApiParam({
    name: 'classId',
    description: 'Class ID',
  })
  @ApiQuery({
    name: 'startDate',
    description: 'Start date in YYYY-MM-DD format',
    required: true,
  })
  @ApiQuery({
    name: 'endDate',
    description: 'End date in YYYY-MM-DD format',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Returns sessions for the specified class and date range',
    type: [Session],
  })
  findByClassAndDateRange(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Query('startDate') startDateString: string,
    @Query('endDate') endDateString: string,
    @Request() req: RequestWithUser,
  ) {
    const startDate = new Date(startDateString);
    const endDate = new Date(endDateString);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
    }

    return this.sessionService.findByClassIdAndDateRange(
      classId,
      startDate,
      endDate,
      req.user.etablissementId,
    );
  }

  @Get(':sessionId/students')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Get students enrolled in a specific session' })
  @ApiParam({
    name: 'sessionId',
    description: 'Session ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the list of students enrolled in the session',
    type: 'array',
  })
  @ApiResponse({ status: 404, description: 'Session not found' })
  getSessionStudents(
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.sessionService.getStudentsForSession(
      sessionId,
      req.user.etablissementId,
    );
  }

  @Get('student')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @ApiOperation({ summary: 'Get sessions for the logged-in student' })
  @ApiQuery({
    name: 'classId',
    description: 'Class ID of the student',
    required: true,
  })
  @ApiQuery({
    name: 'date',
    description: 'Date in YYYY-MM-DD format (optional)',
    required: false,
  })
  @ApiResponse({
    status: 200,
    description: "Returns sessions for the student's class",
    type: [Session],
  })
  findSessionsForStudent(
    @Query('classId', ParseUUIDPipe) classId: string,
    @Query('date') dateString?: string,
    @Request() req?: RequestWithUser,
  ) {
    if (!req?.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (req.user.role !== Role.STUDENT) {
      throw new BadRequestException('User must be a student');
    }

    // Ensure the student belongs to the establishment
    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'Student is not associated with an establishment',
      );
    }

    // If date is provided, get sessions for that date
    if (dateString) {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
      }

      // Get sessions for the class on the specified date
      return this.sessionService.findByClassIdAndDate(
        classId,
        date,
        req.user.etablissementId,
      );
    }

    // Otherwise, get all sessions for the class
    return this.sessionService.findByClassId(classId, req.user.etablissementId);
  }

  @Patch(':id/teacher-absent')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Mark a teacher as absent and cancel the session' })
  @ApiParam({
    name: 'id',
    description: 'Session ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the updated session',
    type: Session,
  })
  markTeacherAbsent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() teacherAbsenceDto: TeacherAbsenceDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Set the updatedBy field
    teacherAbsenceDto.updatedBy = req.user.id;

    return this.sessionService.markTeacherAbsent(
      id,
      teacherAbsenceDto,
      req.user.etablissementId,
    );
  }

  @Post('update-statuses')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Manually trigger session status updates' })
  @ApiResponse({
    status: 200,
    description: 'Returns the number of sessions processed and updated',
    schema: {
      type: 'object',
      properties: {
        processed: {
          type: 'number',
          description: 'Number of sessions processed',
        },
        updated: { type: 'number', description: 'Number of sessions updated' },
      },
    },
  })
  async updateSessionStatuses(@Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    try {
      const result =
        await this.sessionSchedulerService.processBatchedSessionUpdates();
      return result;
    } catch (error) {
      throw new BadRequestException(
        `Failed to update session statuses: ${error.message}`,
      );
    }
  }

  @Post('update-statuses/date/:date')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Manually trigger session status updates for a specific date',
  })
  @ApiParam({
    name: 'date',
    description: 'Date in YYYY-MM-DD format',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the number of sessions processed and updated',
    schema: {
      type: 'object',
      properties: {
        processed: {
          type: 'number',
          description: 'Number of sessions processed',
        },
        updated: { type: 'number', description: 'Number of sessions updated' },
      },
    },
  })
  async updateSessionStatusesForDate(
    @Param('date') dateString: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
    }

    try {
      const result =
        await this.sessionSchedulerService.processSessionsForDate(date);
      return result;
    } catch (error) {
      throw new BadRequestException(
        `Failed to update session statuses: ${error.message}`,
      );
    }
  }
}
