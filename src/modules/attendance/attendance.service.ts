import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Attendance, AttendanceStatus } from './entities/attendance.entity';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { BulkCreateAttendanceDto } from './dto/bulk-create-attendance.dto';
import { SessionAttendanceDto } from './dto/session-attendance.dto';
import { SessionAttendanceWithSessionDto } from './dto/session-attendance-with-session.dto';
import { Session } from '../timetable/entities/session.entity';
import { TeacherProfile } from '../user-managment/teacher/entities/teacher-profile.entity';
import { NotificationService } from '../notification/notification.service';
import { TimetableService } from '../timetable/timetable.service';
import { SessionStatusService } from '../timetable/session-status.service';
import { SessionService } from '../timetable/session.service';

export interface FlattenedAttendanceResponse {
  id: string;
  studentId: string;
  sessionId: string;
  status: AttendanceStatus;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
  timeSlot: string | null;
  date: string | null;
  teacherName: string | null;
  subjectName: string | null;
  className: string | null;
}

@Injectable()
export class AttendanceService {
  private readonly logger = new Logger(AttendanceService.name);

  constructor(
    @InjectRepository(Attendance)
    private attendanceRepository: Repository<Attendance>,
    @InjectRepository(Session)
    private sessionRepository: Repository<Session>,
    @InjectRepository(TeacherProfile)
    private teacherProfileRepository: Repository<TeacherProfile>,
    private timetableService: TimetableService,
    private notificationService: NotificationService,
    private sessionStatusService: SessionStatusService,
    private sessionService: SessionService,
  ) {}

  async create(
    createAttendanceDto: CreateAttendanceDto,
    etablissementId?: string,
    userId?: string,
  ): Promise<Attendance> {
    try {
      // Create the attendance record
      const attendance = this.attendanceRepository.create({
        ...createAttendanceDto,
        etablissementId,
        createdBy: userId,
        updatedBy: userId,
      });

      const savedAttendance = await this.attendanceRepository.save(attendance);

      // Update session statistics if session ID is provided
      if (savedAttendance.sessionId) {
        await this.sessionService.updateSessionAttendanceStatistics(
          savedAttendance.sessionId,
        );
      }

      return savedAttendance;
    } catch (error) {
      this.logger.error(`Error creating attendance record: ${error.message}`);
      throw error;
    }
  }

  async bulkCreate(
    bulkCreateDto: BulkCreateAttendanceDto,
    etablissementId?: string,
    userId?: string,
  ): Promise<Attendance[]> {
    try {
      // Create attendance records for each student
      const attendanceRecords = bulkCreateDto.records.map((record) =>
        this.attendanceRepository.create({
          studentId: record.studentId,
          ...record.attendance,
          etablissementId,
          createdBy: userId,
          updatedBy: userId,
        }),
      );

      const savedRecords =
        await this.attendanceRepository.save(attendanceRecords);

      // Update session statistics for each record
      for (const record of savedRecords) {
        if (record.sessionId) {
          await this.sessionService.updateSessionAttendanceStatistics(
            record.sessionId,
          );
        }
      }

      return savedRecords;
    } catch (error) {
      this.logger.error(
        `Error creating bulk attendance records: ${error.message}`,
      );
      throw error;
    }
  }

  async findAll(etablissementId?: string): Promise<Attendance[]> {
    const queryBuilder =
      this.attendanceRepository.createQueryBuilder('attendance');

    if (etablissementId) {
      queryBuilder.where('attendance.etablissementId = :etablissementId', {
        etablissementId,
      });
    }

    return queryBuilder.getMany();
  }

  async findOne(id: string, etablissementId?: string): Promise<Attendance> {
    const queryBuilder = this.attendanceRepository
      .createQueryBuilder('attendance')
      .where('attendance.id = :id', { id });

    if (etablissementId) {
      queryBuilder.andWhere('attendance.etablissementId = :etablissementId', {
        etablissementId,
      });
    }

    const attendance = await queryBuilder.getOne();

    if (!attendance) {
      throw new Error(`Attendance record with ID ${id} not found`);
    }

    return attendance;
  }
  async findByStudent(
    studentId: string,
    options?: {
      startDate?: string;
      endDate?: string;
      status?: AttendanceStatus;
    },
    etablissementId?: string,
  ): Promise<FlattenedAttendanceResponse[]> {
    try {
      const studentProfile =
        await this.sessionService.getStudentProfileByUserId(studentId);

      if (!studentProfile) {
        this.logger.warn(`Student profile not found for userId: ${studentId}`);
        return [];
      }

      const studentProfileId = studentProfile.id;

      const queryBuilder = this.attendanceRepository
        .createQueryBuilder('attendance')
        .leftJoinAndSelect('attendance.session', 'session')
        .leftJoinAndSelect('attendance.studentProfile', 'studentProfile')
        .leftJoinAndSelect('studentProfile.user', 'user')
        .where('attendance.studentId = :studentProfileId', {
          studentProfileId,
        });

      if (etablissementId) {
        queryBuilder.andWhere(
          '(attendance.etablissementId = :etablissementId OR attendance.etablissementId IS NULL)',
          { etablissementId },
        );
      }

      if (options?.status) {
        queryBuilder.andWhere('attendance.status = :status', {
          status: options.status,
        });
      }

      const attendanceRecords = await queryBuilder.getMany();

      let filteredRecords = attendanceRecords;
      if (options?.startDate || options?.endDate) {
        filteredRecords = attendanceRecords.filter((record) => {
          // Handle cases where session might be null or date might be invalid
          const recordDate = record.session?.date
            ? new Date(record.session.date)
            : new Date(record.createdAt);

          if (isNaN(recordDate.getTime())) {
            // Invalid date, exclude from results
            return false;
          }

          const startDate = options.startDate
            ? new Date(options.startDate)
            : null;
          const endDate = options.endDate ? new Date(options.endDate) : null;

          if (startDate && isNaN(startDate.getTime())) {
            // Invalid start date, ignore it
            return endDate ? recordDate <= endDate : true;
          }
          if (endDate && isNaN(endDate.getTime())) {
            // Invalid end date, ignore it
            return startDate ? recordDate >= startDate : true;
          }

          if (startDate && endDate) {
            return recordDate >= startDate && recordDate <= endDate;
          } else if (startDate) {
            return recordDate >= startDate;
          } else if (endDate) {
            return recordDate <= endDate;
          }
          return true;
        });
      }

      return filteredRecords.map((record) => {
        // Safely handle the date conversion
        let formattedDate = null;
        if (record.session?.date) {
          try {
            const dateObj = new Date(record.session.date);
            if (!isNaN(dateObj.getTime())) {
              formattedDate = dateObj.toISOString().split('T')[0];
            }
          } catch (e) {
            this.logger.warn(
              `Invalid date format for session ${record.session.id}: ${record.session.date}`,
            );
          }
        }

        return {
          id: record.id,
          studentId: record.studentId,
          sessionId: record.sessionId,
          status: record.status,
          notes: record.notes,
          createdAt: record.createdAt,
          updatedAt: record.updatedAt,
          timeSlot: record.session?.timeSlot || null,
          date: formattedDate,
          teacherName: record.session?.teacherName || null,
          subjectName: record.session?.subjectName || null,
          className: record.session?.className || null,
        };
      });
    } catch (error) {
      this.logger.error(
        `Error finding attendance records for student ${studentId}: ${error.message}`,
      );
      throw error;
    }
  }

  async update(
    id: string,
    updateAttendanceDto: UpdateAttendanceDto,
    etablissementId?: string,
    userId?: string,
  ): Promise<Attendance> {
    try {
      const attendance = await this.findOne(id, etablissementId);

      // Update the attendance record
      Object.assign(attendance, updateAttendanceDto);
      attendance.updatedAt = new Date();
      if (userId) {
        attendance.updatedBy = userId;
      }

      const updatedAttendance =
        await this.attendanceRepository.save(attendance);

      // Update session statistics if session ID is provided
      if (updatedAttendance.sessionId) {
        await this.sessionService.updateSessionAttendanceStatistics(
          updatedAttendance.sessionId,
        );
      }

      return updatedAttendance;
    } catch (error) {
      this.logger.error(`Error updating attendance record: ${error.message}`);
      throw error;
    }
  }

  async remove(id: string, etablissementId?: string): Promise<void> {
    try {
      const attendance = await this.findOne(id, etablissementId);
      const sessionId = attendance.sessionId;

      const queryBuilder = this.attendanceRepository
        .createQueryBuilder('attendance')
        .where('attendance.id = :id', { id });

      if (etablissementId) {
        queryBuilder.andWhere('attendance.etablissementId = :etablissementId', {
          etablissementId,
        });
      }

      const result = await queryBuilder.delete().execute();

      if (result.affected === 0) {
        throw new Error(`Attendance record with ID ${id} not found`);
      }

      // Update session statistics if session ID is provided
      if (sessionId) {
        await this.sessionService.updateSessionAttendanceStatistics(sessionId);
      }
    } catch (error) {
      this.logger.error(`Error removing attendance record: ${error.message}`);
      throw error;
    }
  }

  async getStudentAttendanceReport(
    studentId: string,
    startDate: string,
    endDate: string,
    // userId and userRole are handled by controller security and not directly used in findByStudent's query
    // userId?: string,
    // userRole?: Role,
  ): Promise<any> {
    try {
      const attendanceRecords = await this.findByStudent(
        studentId,
        { startDate, endDate },
        // The etablissementId parameter is now the only one expected after options
        // It will be passed from the controller, or undefined if not available
        undefined, // Pass undefined or actual etablissementId from a user context if available
      );

      // Calculate statistics
      const totalRecords = attendanceRecords.length;
      const presentCount = attendanceRecords.filter(
        (record) => record.status === AttendanceStatus.PRESENT,
      ).length;
      const absentCount = attendanceRecords.filter(
        (record) => record.status === AttendanceStatus.ABSENT,
      ).length;
      const lateCount = attendanceRecords.filter(
        (record) => record.status === AttendanceStatus.LATE,
      ).length;
      const leftEarlyCount = attendanceRecords.filter(
        (record) => record.status === AttendanceStatus.LEFT_EARLY,
      ).length;

      return {
        studentId,
        startDate,
        endDate,
        totalRecords,
        presentCount,
        absentCount,
        lateCount,
        leftEarlyCount,
        attendanceRate:
          totalRecords > 0 ? (presentCount / totalRecords) * 100 : 0,
        records: attendanceRecords,
      };
    } catch (error) {
      this.logger.error(
        `Error generating attendance report for student ${studentId}: ${error.message}`,
      );
      throw error;
    }
  }

  async getClassAttendanceReport(classId: string, date: string): Promise<any> {
    // Here we would need to find all students in the class and their attendance
    // This would likely require additional repositories and relations
    // For now, this is a placeholder for the functionality
    return {
      classId,
      date,
      message: 'Class attendance report functionality not yet implemented',
    };
  }

  private async verifyParentChildRelationship(
    _parentId: string,
    _studentId: string,
  ): Promise<boolean> {
    void _parentId; // Mark as used for linter
    void _studentId; // Mark as used for linter
    // This is a placeholder for the actual implementation
    // In a real implementation, you would query the parent-student relationship table
    return true;
  }

  async createSessionAttendance(
    sessionAttendanceDto: SessionAttendanceDto,
  ): Promise<Attendance[]> {
    try {
      const { sessionId, records } = sessionAttendanceDto;
      const session = await this.sessionRepository.findOne({
        where: { id: sessionId },
      });

      if (!session) {
        throw new Error(`Session with ID ${sessionId} not found`);
      }

      const attendanceRecords = records.map((record) =>
        this.attendanceRepository.create({
          ...record,
          sessionId,
          etablissementId: session.etablissementId,
        }),
      );

      const savedRecords =
        await this.attendanceRepository.save(attendanceRecords);

      // Update session statistics
      await this.sessionService.updateSessionAttendanceStatistics(sessionId);

      return savedRecords;
    } catch (error) {
      this.logger.error(`Error creating session attendance: ${error.message}`);
      throw error;
    }
  }

  async createSessionAttendanceWithSession(
    sessionAttendanceDto: SessionAttendanceWithSessionDto,
  ): Promise<Attendance[]> {
    try {
      const { className, subject, day, timeSlot, date, records, sessionId } =
        sessionAttendanceDto;

      // Normalize the timeSlot before creating or updating the session
      const normalizedTimeSlot = this.normalizeTimeSlot(timeSlot);

      // Create or update session
      const session = this.sessionRepository.create({
        className,
        subjectName: subject,
        day,
        timeSlot: normalizedTimeSlot,
        date: new Date(date),
        id: sessionId,
      });

      const savedSession = await this.sessionRepository.save(session);

      // Log the student IDs being used for attendance records
      this.logger.log(
        `Creating attendance records for session ${session.id} with student IDs: ${JSON.stringify(records.map((r) => r.studentId))}`,
      );

      // Create attendance records for each student
      // Fetch student profiles to get their actual profile IDs (not user IDs)
      const studentProfiles = await Promise.all(
        records.map((record) =>
          this.sessionService.getStudentProfileByUserId(record.studentId),
        ),
      );

      const attendanceData = records.map((record) => {
        const studentProfile = studentProfiles.find(
          (profile) => profile?.userId === record.studentId,
        );

        if (!studentProfile) {
          this.logger.error(
            `Student profile not found for userId: ${record.studentId}`,
          );
          throw new Error(
            `Student profile not found for userId: ${record.studentId}`,
          );
        }

        // Create a base attendance record object
        const attendanceRecord: any = {
          studentId: studentProfile.id, // Use the actual student profile ID here
          sessionId: savedSession.id,
          className: savedSession.className,
          subjectName: savedSession.subjectName,
          day: savedSession.day,
          timeSlot: savedSession.timeSlot,
          date: savedSession.date,
          status: record.status || AttendanceStatus.ABSENT, // Use provided status or default to ABSENT
          createdBy: savedSession.createdBy,
          etablissementId: savedSession.etablissementId,
        };

        return attendanceRecord;
      });

      const savedRecords = await this.attendanceRepository.save(attendanceData);

      // Update session statistics
      await this.sessionService.updateSessionAttendanceStatistics(
        savedSession.id,
      );

      return savedRecords;
    } catch (error) {
      this.logger.error(
        `Error creating session attendance with session: ${error.message}`,
      );
      throw error;
    }
  }

  private normalizeTimeSlot(time: string): string {
    // Trim whitespace and convert to lowercase for consistent parsing
    const cleanedTime = time.trim().toLowerCase();

    // 1. Check if the time is already in the 'HH => HH' format (e.g., "08 => 09")
    if (/^\s*\d{1,2}\s*=>\s*\d{1,2}\s*$/.test(cleanedTime)) {
      // Ensure consistent two-digit format with padding and correct spacing
      const parts = cleanedTime.split('=>').map((s) => parseInt(s.trim(), 10));
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        return `${String(parts[0]).padStart(2, '0')} => ${String(parts[1]).padStart(2, '0')}`;
      }
    }

    // 2. Handle 'Xam' or 'Xpm' formats (e.g., "6pm", "7am", "6 pm")
    const ampmMatch = cleanedTime.match(/^(\d{1,2})\s*(am|pm)$/);
    if (ampmMatch) {
      let hour = parseInt(ampmMatch[1], 10);
      const ampm = ampmMatch[2];

      if (ampm === 'pm' && hour < 12) {
        hour += 12;
      } else if (ampm === 'am' && hour === 12) {
        hour = 0; // 12 AM (midnight) should be 00
      }

      const nextHour = hour + 1; // Assuming sessions are 1 hour long
      return `${String(hour).padStart(2, '0')} => ${String(nextHour).padStart(2, '0')}`;
    }

    // 3. Handle single 24-hour format (e.g., "18", "06", "18:00", "06:00")
    // This covers cases where only a starting hour is provided.
    const militaryHourMatch = cleanedTime.match(/^(\d{1,2})(:(\d{2}))?$/);
    if (militaryHourMatch) {
      const hour = parseInt(militaryHourMatch[1], 10);
      // Basic validation for hour range
      if (hour >= 0 && hour <= 23) {
        const nextHour = hour + 1;
        return `${String(hour).padStart(2, '0')} => ${String(nextHour).padStart(2, '0')}`;
      }
    }

    // If no recognized format, return original string (or throw error for strict validation)
    return time;
  }

  async findBySession(sessionId: string): Promise<Attendance[]> {
    const queryBuilder = this.attendanceRepository
      .createQueryBuilder('attendance')
      .where('attendance.sessionId = :sessionId', { sessionId });

    return queryBuilder.getMany();
  }

  async getAttendanceBySession(
    date: string,
    etablissementId?: string,
  ): Promise<Attendance[]> {
    try {
      const queryBuilder = this.attendanceRepository
        .createQueryBuilder('attendance')
        .leftJoinAndSelect('attendance.session', 'session')
        .where('session.date = :date', { date });

      if (etablissementId) {
        queryBuilder.andWhere('session.etablissementId = :etablissementId', {
          etablissementId,
        });
      }

      return queryBuilder.getMany();
    } catch (error) {
      this.logger.error(
        `Error getting attendance by session: ${error.message}`,
      );
      throw error;
    }
  }

  async getTeacherAttendanceHistory(
    teacherId: string,
    startDate: string,
    endDate: string,
    etablissementId?: string,
  ): Promise<Attendance[]> {
    try {
      const queryBuilder = this.attendanceRepository
        .createQueryBuilder('attendance')
        .leftJoinAndSelect('attendance.session', 'session')
        .where('session.teacherId = :teacherId', { teacherId })
        .andWhere('session.date BETWEEN :startDate AND :endDate', {
          startDate,
          endDate,
        });

      if (etablissementId) {
        queryBuilder.andWhere('session.etablissementId = :etablissementId', {
          etablissementId,
        });
      }

      return queryBuilder.getMany();
    } catch (error) {
      this.logger.error(
        `Error getting teacher attendance history: ${error.message}`,
      );
      throw error;
    }
  }

  async getTeacherAttendanceReports(
    teacherId: string,
    startDate: string,
    endDate: string,
    etablissementId?: string,
  ): Promise<any> {
    try {
      const attendanceRecords = await this.getTeacherAttendanceHistory(
        teacherId,
        startDate,
        endDate,
        etablissementId,
      );

      // Calculate statistics
      const totalRecords = attendanceRecords.length;
      const presentCount = attendanceRecords.filter(
        (record) => record.status === AttendanceStatus.PRESENT,
      ).length;
      const absentCount = attendanceRecords.filter(
        (record) => record.status === AttendanceStatus.ABSENT,
      ).length;
      const lateCount = attendanceRecords.filter(
        (record) => record.status === AttendanceStatus.LATE,
      ).length;
      const leftEarlyCount = attendanceRecords.filter(
        (record) => record.status === AttendanceStatus.LEFT_EARLY,
      ).length;

      return {
        teacherId,
        startDate,
        endDate,
        totalRecords,
        presentCount,
        absentCount,
        lateCount,
        leftEarlyCount,
        attendanceRate:
          totalRecords > 0 ? (presentCount / totalRecords) * 100 : 0,
        records: attendanceRecords,
      };
    } catch (error) {
      this.logger.error(
        `Error generating teacher attendance report for teacher ${teacherId}: ${error.message}`,
      );
      throw error;
    }
  }

  async deleteByEtablissementId(etablissementId: string): Promise<void> {
    try {
      // Delete all attendance records for the given etablissementId
      const attendanceDeleteResult = await this.attendanceRepository
        .createQueryBuilder()
        .delete()
        .from(Attendance)
        .where('etablissementId = :etablissementId', { etablissementId })
        .execute();

      this.logger.log(
        `Deleted ${attendanceDeleteResult.affected || 0} attendance records for etablissementId: ${etablissementId}`,
      );

      // Delete all sessions for the given etablissementId
      const sessionDeleteResult = await this.sessionRepository
        .createQueryBuilder()
        .delete()
        .from(Session)
        .where('etablissementId = :etablissementId', { etablissementId })
        .execute();

      this.logger.log(
        `Deleted ${sessionDeleteResult.affected || 0} sessions for etablissementId: ${etablissementId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error deleting attendance and sessions for etablissementId ${etablissementId}: ${error.message}`,
      );
      throw error;
    }
  }
}
