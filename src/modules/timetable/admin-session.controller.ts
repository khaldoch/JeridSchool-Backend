import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
  Request,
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
import { SessionSchedulerService } from './session-scheduler.service';
import { Session, SessionStatus } from './entities/session.entity';
import { TeacherAbsenceDto } from './dto/teacher-absence.dto';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { Roles } from '@/auth/decorators/roles.decorator';
import { Role } from '@/auth/enums/role.enum';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';

/**
 * Controller for admin-specific session management endpoints
 */
@ApiTags('Admin Sessions')
@Controller('admin/sessions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminSessionController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly sessionSchedulerService: SessionSchedulerService,
  ) {}

  /**
   * Get all sessions with pagination and filtering options
   */
  @Get()
  @ApiOperation({ summary: 'Get all sessions with pagination and filtering' })
  @ApiQuery({
    name: 'page',
    description: 'Page number (0-based)',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'limit',
    description: 'Number of items per page',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'status',
    description: 'Filter by session status',
    required: false,
    enum: SessionStatus,
  })
  @ApiQuery({
    name: 'teacherId',
    description: 'Filter by teacher ID',
    required: false,
    type: String,
  })
  @ApiQuery({
    name: 'date',
    description: 'Filter by date (YYYY-MM-DD)',
    required: false,
    type: String,
  })
  @ApiQuery({
    name: 'startDate',
    description: 'Filter by start date (YYYY-MM-DD) - for date range filtering',
    required: false,
    type: String,
  })
  @ApiQuery({
    name: 'endDate',
    description: 'Filter by end date (YYYY-MM-DD) - for date range filtering',
    required: false,
    type: String,
  })
  @ApiQuery({
    name: 'classId',
    description: 'Filter by class ID',
    required: false,
    type: String,
  })
  @ApiQuery({
    name: 'search',
    description: 'Search in teacher name, class name, or subject name',
    required: false,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Returns sessions with pagination metadata',
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: { $ref: '#/components/schemas/Session' },
        },
        meta: {
          type: 'object',
          properties: {
            totalItems: { type: 'number' },
            itemsPerPage: { type: 'number' },
            totalPages: { type: 'number' },
            currentPage: { type: 'number' },
          },
        },
      },
    },
  })
  async findAll(
    @Query('page') page = 0,
    @Query('limit') limit = 10,
    @Query('status') status?: SessionStatus,
    @Query('teacherId') teacherId?: string,
    @Query('date') dateString?: string,
    @Query('startDate') startDateString?: string,
    @Query('endDate') endDateString?: string,
    @Query('classId') classId?: string,
    @Query('search') search?: string,
    @Request() req?: RequestWithUser,
  ) {
    if (!req?.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    let date: Date | undefined;
    let startDate: Date | undefined;
    let endDate: Date | undefined;

    // Handle single date filter
    if (dateString) {
      date = new Date(dateString);
      if (isNaN(date.getTime())) {
        throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
      }
    }

    // Handle date range filter
    if (startDateString) {
      startDate = new Date(startDateString);
      if (isNaN(startDate.getTime())) {
        throw new BadRequestException(
          'Invalid start date format. Use YYYY-MM-DD',
        );
      }
    }

    if (endDateString) {
      endDate = new Date(endDateString);
      if (isNaN(endDate.getTime())) {
        throw new BadRequestException(
          'Invalid end date format. Use YYYY-MM-DD',
        );
      }
    }

    return this.sessionService.findAllWithAdvancedFilters(
      page,
      limit,
      status,
      teacherId,
      date,
      startDate,
      endDate,
      classId,
      search,
    );
  }

  /**
   * Mark a teacher as absent for a specific date and cancel all their sessions
   */
  @Post('teacher/:teacherId/absent')
  @ApiOperation({
    summary:
      'Mark a teacher as absent for a specific date and cancel all their sessions',
  })
  @ApiParam({
    name: 'teacherId',
    description: 'Teacher ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the number of sessions canceled',
    schema: {
      type: 'object',
      properties: {
        canceled: {
          type: 'number',
          description: 'Number of sessions canceled',
        },
      },
    },
  })
  async markTeacherAbsentForDate(
    @Param('teacherId', ParseUUIDPipe) teacherId: string,
    @Body() teacherAbsenceDto: TeacherAbsenceDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!teacherAbsenceDto.date) {
      throw new BadRequestException('Date is required');
    }

    // Set the updatedBy field
    teacherAbsenceDto.updatedBy = req.user.id;

    // Force cancelAllDaySessions to true
    teacherAbsenceDto.cancelAllDaySessions = true;

    try {
      // Find any session for this teacher on this date to use as a reference
      const sessions = await this.sessionService.findByTeacherAndDate(
        teacherId,
        teacherAbsenceDto.date,
      );

      if (sessions.length === 0) {
        return {
          canceled: 0,
          message: 'No sessions found for this teacher on the specified date',
        };
      }

      // Use the first session as a reference
      const referenceSession = sessions[0];

      // Mark the teacher as absent for this session, which will cancel all sessions for the day
      await this.sessionService.markTeacherAbsent(
        referenceSession.id,
        teacherAbsenceDto,
      );

      return {
        canceled: sessions.length,
        message: `Successfully canceled ${sessions.length} sessions for teacher on ${teacherAbsenceDto.date.toISOString().split('T')[0]}`,
      };
    } catch (error) {
      throw new BadRequestException(
        `Failed to mark teacher as absent: ${error.message}`,
      );
    }
  }

  /**
   * Manually trigger session status updates
   */
  @Post('update-statuses')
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

  /**
   * Get session statistics
   */
  @Get('statistics')
  @ApiOperation({ summary: 'Get session statistics' })
  @ApiQuery({
    name: 'startDate',
    description: 'Start date in YYYY-MM-DD format',
    required: false,
  })
  @ApiQuery({
    name: 'endDate',
    description: 'End date in YYYY-MM-DD format',
    required: false,
  })
  @ApiResponse({
    status: 200,
    description: 'Returns session statistics',
    schema: {
      type: 'object',
      properties: {
        total: { type: 'number', description: 'Total number of sessions' },
        byStatus: {
          type: 'object',
          additionalProperties: { type: 'number' },
          description: 'Number of sessions by status',
        },
        byTeacher: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              teacherId: { type: 'string' },
              teacherName: { type: 'string' },
              total: { type: 'number' },
              reported: { type: 'number' },
              notReported: { type: 'number' },
              canceled: { type: 'number' },
              reportingRate: { type: 'number' },
            },
          },
        },
      },
    },
  })
  async getSessionStatistics(
    @Query('startDate') startDateString?: string,
    @Query('endDate') endDateString?: string,
    @Request() req?: RequestWithUser,
  ) {
    if (!req?.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (startDateString) {
      startDate = new Date(startDateString);
      if (isNaN(startDate.getTime())) {
        throw new BadRequestException(
          'Invalid start date format. Use YYYY-MM-DD',
        );
      }
    }

    if (endDateString) {
      endDate = new Date(endDateString);
      if (isNaN(endDate.getTime())) {
        throw new BadRequestException(
          'Invalid end date format. Use YYYY-MM-DD',
        );
      }
    }

    return this.sessionService.getSessionStatistics(startDate, endDate);
  }
}
