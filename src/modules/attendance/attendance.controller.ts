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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { BulkCreateAttendanceDto } from './dto/bulk-create-attendance.dto';
import { SessionAttendanceDto } from './dto/session-attendance.dto';
import { SessionAttendanceWithSessionDto } from './dto/session-attendance-with-session.dto';
import { Attendance, AttendanceStatus } from './entities/attendance.entity';
import { Roles } from '@/auth/decorators/roles.decorator';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { Role } from '@/auth/enums/role.enum';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';

@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('Attendance')
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post()
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Create a new attendance record' })
  @ApiBody({ type: CreateAttendanceDto })
  @ApiResponse({
    status: 201,
    description: 'Attendance record successfully created',
    type: Attendance,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  create(
    @Body() createAttendanceDto: CreateAttendanceDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    createAttendanceDto.createdBy = req.user.id;
    return this.attendanceService.create(
      createAttendanceDto,
      req.user.etablissementId,
    );
  }

  @Post('bulk')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Create multiple attendance records at once' })
  @ApiBody({ type: BulkCreateAttendanceDto })
  @ApiResponse({
    status: 201,
    description: 'Attendance records successfully created',
    type: [Attendance],
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  bulkCreate(
    @Body() bulkCreateDto: BulkCreateAttendanceDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    bulkCreateDto.createdBy = req.user.id;
    return this.attendanceService.bulkCreate(
      bulkCreateDto,
      req.user.etablissementId,
    );
  }

  @Get()
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Get all attendance records' })
  @ApiResponse({
    status: 200,
    description: 'Returns all attendance records',
    type: [Attendance],
  })
  findAll(@Request() req: RequestWithUser) {
    return this.attendanceService.findAll(req.user?.etablissementId);
  }

  @Get(':id')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Get an attendance record by ID' })
  @ApiParam({ name: 'id', description: 'Attendance record ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns the attendance record',
    type: Attendance,
  })
  @ApiResponse({ status: 404, description: 'Attendance record not found' })
  findOne(@Param('id') id: string, @Request() req: RequestWithUser) {
    return this.attendanceService.findOne(id, req.user?.etablissementId);
  }

  @Get('student/my')
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARENT, Role.STUDENT)
  @ApiOperation({
    summary: 'Get attendance records for the authenticated student',
  })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: AttendanceStatus })
  @ApiResponse({
    status: 200,
    description: 'Returns attendance records for the student',
    type: [Attendance],
  })
  findByStudent(
    @Request() req: RequestWithUser,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('status') status?: AttendanceStatus,
  ) {
    if (!req.user || !req.user.id) {
      throw new UnauthorizedException('User not authenticated or ID missing');
    }
    const studentId = req.user.id;

    return this.attendanceService.findByStudent(
      studentId,
      { startDate, endDate, status },
      req.user?.etablissementId,
    );
  }

  @Get('report/student/:studentId')
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARENT, Role.STUDENT)
  @ApiOperation({
    summary: 'Get attendance report for a student',
  })
  @ApiParam({
    name: 'studentId',
    description: 'Student ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiQuery({
    name: 'startDate',
    description: 'Start date (YYYY-MM-DD)',
    required: true,
    type: 'string',
  })
  @ApiQuery({
    name: 'endDate',
    description: 'End date (YYYY-MM-DD)',
    required: true,
    type: 'string',
  })
  getStudentReport(
    @Param('studentId') studentId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.attendanceService.getStudentAttendanceReport(
      studentId,
      startDate,
      endDate,
    );
  }

  @Patch(':id')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Update an attendance record' })
  @ApiParam({ name: 'id', description: 'Attendance record ID' })
  @ApiBody({ type: UpdateAttendanceDto })
  @ApiResponse({
    status: 200,
    description: 'Attendance record successfully updated',
    type: Attendance,
  })
  @ApiResponse({ status: 404, description: 'Attendance record not found' })
  update(
    @Param('id') id: string,
    @Body() updateAttendanceDto: UpdateAttendanceDto,
    @Request() req: RequestWithUser,
  ) {
    return this.attendanceService.update(
      id,
      updateAttendanceDto,
      req.user?.etablissementId,
    );
  }

  @Delete(':id')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Delete an attendance record' })
  @ApiParam({ name: 'id', description: 'Attendance record ID' })
  @ApiResponse({
    status: 200,
    description: 'Attendance record successfully deleted',
  })
  @ApiResponse({ status: 404, description: 'Attendance record not found' })
  remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    return this.attendanceService.remove(id, req.user?.etablissementId);
  }

  @Delete('etablissement/:etablissementId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({
    summary:
      'Delete all attendance records and sessions for an establishment (SUPER_ADMIN and ADMIN only)',
  })
  @ApiParam({ name: 'etablissementId', description: 'Establishment ID' })
  @ApiResponse({
    status: 200,
    description: 'Attendance records and sessions successfully deleted',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - User does not have the required role',
  })
  async deleteByEtablissementId(
    @Param('etablissementId') etablissementId: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    // Ensure the user is an ADMIN or SUPER_ADMIN before allowing this operation
    if (
      req.user.role === Role.ADMIN &&
      req.user.etablissementId !== etablissementId
    ) {
      throw new UnauthorizedException(
        'You can only delete attendance for your own establishment',
      );
    }

    if (req.user.role !== Role.SUPER_ADMIN && req.user.role !== Role.ADMIN) {
      throw new UnauthorizedException(
        'You do not have permission to perform this action',
      );
    }

    await this.attendanceService.deleteByEtablissementId(etablissementId);
  }

  @Post('session')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Create attendance records for a session' })
  @ApiBody({ type: SessionAttendanceDto })
  @ApiResponse({ status: 201, description: 'Attendance records created' })
  createSessionAttendance(
    @Body() sessionAttendanceDto: SessionAttendanceDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    return this.attendanceService.createSessionAttendance(sessionAttendanceDto);
  }

  @Post('session-with-session')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Create a new session and attendance records for it',
  })
  @ApiBody({ type: SessionAttendanceWithSessionDto })
  @ApiResponse({ status: 201, description: 'Session and attendance created' })
  createSessionAttendanceWithSession(
    @Body() sessionAttendanceDto: SessionAttendanceWithSessionDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    return this.attendanceService.createSessionAttendanceWithSession(
      sessionAttendanceDto,
    );
  }

  @Get('session/:sessionId')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Get all attendance records for a specific session',
  })
  @ApiParam({ name: 'sessionId', description: 'Session ID' })
  @ApiResponse({ status: 200, type: [Attendance] })
  findBySession(@Param('sessionId') sessionId: string) {
    return this.attendanceService.findBySession(sessionId);
  }

  @Get('session-attendance')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Get attendance records by session date' })
  @ApiQuery({ name: 'date', description: 'Date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'etablissementId', required: false })
  @ApiResponse({ status: 200, type: [Attendance] })
  getAttendanceBySession(
    @Query('date') date?: string,
    @Query('etablissementId') etablissementId?: string,
  ) {
    return this.attendanceService.getAttendanceBySession(date, etablissementId);
  }

  @Get('teacher-history/:teacherId')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Get attendance history for a specific teacher' })
  @ApiParam({ name: 'teacherId', description: 'Teacher User ID' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'classFilter', required: false })
  @ApiResponse({ status: 200, type: [Attendance] })
  getTeacherAttendanceHistory(
    @Param('teacherId') teacherId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('classFilter') classFilter?: string,
  ) {
    void classFilter; // Suppress linter warning, not used directly in service method call
    return this.attendanceService.getTeacherAttendanceHistory(
      teacherId,
      startDate || '',
      endDate || '',
    );
  }

  @Get('teacher-reports/:teacherId')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({ summary: 'Get attendance reports for a specific teacher' })
  @ApiParam({ name: 'teacherId', description: 'Teacher User ID' })
  @ApiQuery({
    name: 'timeRange',
    required: false,
    enum: ['daily', 'weekly', 'monthly'],
  })
  @ApiQuery({ name: 'classFilter', required: false })
  @ApiResponse({ status: 200, type: [Object] })
  getTeacherAttendanceReports(
    @Param('teacherId') teacherId: string,
    @Query('timeRange') timeRange?: string,
    @Query('classFilter') classFilter?: string,
  ) {
    void classFilter; // Suppress linter warning, not used directly in service method call
    const today = new Date();
    const startDate = new Date();
    const endDate = new Date();

    switch (timeRange) {
      case 'daily':
        // No change, already set to today
        break;
      case 'weekly':
        startDate.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
        endDate.setDate(today.getDate() + (6 - today.getDay())); // End of week (Saturday)
        break;
      case 'monthly':
        startDate.setDate(1);
        endDate.setMonth(today.getMonth() + 1);
        endDate.setDate(0); // Last day of current month
        break;
      default:
        // Default to daily if no timeRange or invalid
        break;
    }

    // Convert dates to YYYY-MM-DD string format expected by service
    const start = startDate.toISOString().split('T')[0];
    const end = endDate.toISOString().split('T')[0];

    return this.attendanceService.getTeacherAttendanceReports(
      teacherId,
      start,
      end,
    );
  }
}
