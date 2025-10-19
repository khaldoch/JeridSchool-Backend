import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  Between,
  Not,
  Equal,
  MoreThanOrEqual,
  LessThanOrEqual,
} from 'typeorm';
import { Session, SessionStatus } from './entities/session.entity';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { TeacherAbsenceDto } from './dto/teacher-absence.dto';
import { TimetableService } from './timetable.service';
import { TeacherService } from './teacher.service';
import { Class } from '../academic/class/entities/class.entity';
import { Subject } from '../academic/subject/entities/subject.entity';
import { StudentProfile } from '../user-managment/student/entities/student-profile.entity';
import { TeacherProfile } from '../user-managment/teacher/entities/teacher-profile.entity';
import {
  Attendance,
  AttendanceStatus,
} from '../attendance/entities/attendance.entity';

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
    private readonly teacherService: TeacherService,
    @InjectRepository(StudentProfile)
    private readonly studentProfileRepository: Repository<StudentProfile>,
    @InjectRepository(TeacherProfile)
    private readonly teacherProfileRepository: Repository<TeacherProfile>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    private readonly timetableService: TimetableService,
  ) {}

  async create(
    createSessionDto: CreateSessionDto,
    etablissementId?: string,
  ): Promise<Session> {
    try {
      const session = this.sessionRepository.create({
        ...createSessionDto,
        date: new Date(createSessionDto.date),
        etablissementId: etablissementId,
      });
      return this.sessionRepository.save(session);
    } catch (error) {
      this.logger.error(`Error creating session: ${error.message}`);
      throw new InternalServerErrorException('Failed to create session');
    }
  }

  async findAll(etablissementId?: string): Promise<Session[]> {
    const whereCondition: any = {};

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    return this.sessionRepository.find({
      where: whereCondition,
      order: { date: 'DESC', timeSlot: 'ASC' },
    });
  }

  async findOne(id: string, etablissementId?: string): Promise<Session> {
    const whereCondition: any = { id };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    const session = await this.sessionRepository.findOne({
      where: whereCondition,
    });
    if (!session) {
      throw new NotFoundException(`Session with ID "${id}" not found`);
    }
    return session;
  }

  async update(
    id: string,
    updateSessionDto: UpdateSessionDto,
    etablissementId?: string,
  ): Promise<Session> {
    try {
      const session = await this.findOne(id, etablissementId);

      // Update session properties
      Object.assign(session, updateSessionDto);

      // If date is provided as string, convert to Date object
      if (updateSessionDto.date) {
        session.date = new Date(updateSessionDto.date);
      }

      return this.sessionRepository.save(session);
    } catch (error) {
      this.logger.error(`Error updating session: ${error.message}`);
      throw new InternalServerErrorException('Failed to update session');
    }
  }

  async remove(id: string, etablissementId?: string): Promise<void> {
    const whereCondition: any = { id };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    const result = await this.sessionRepository.delete(whereCondition);
    if (result.affected === 0) {
      throw new NotFoundException(`Session with ID "${id}" not found`);
    }
  }

  async findByTeacher(
    teacherId: string,
    etablissementId?: string,
  ): Promise<Session[]> {
    // Convert user ID to teacher profile ID
    const teacherProfile = await this.teacherProfileRepository.findOne({
      where: { userId: teacherId },
    });

    if (!teacherProfile) {
      this.logger.warn(`Teacher profile not found for user ID: ${teacherId}`);
      return []; // Return empty array if no teacher profile found
    }

    const actualTeacherId = teacherProfile.id;

    const whereCondition: any = { teacherId: actualTeacherId };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    const sessions = await this.sessionRepository.find({
      where: whereCondition,
      relations: ['teacherProfile', 'teacherProfile.user'],
      order: { date: 'DESC', timeSlot: 'ASC' },
    });

    // Calculate student count for each session and convert timeSlot
    for (const session of sessions) {
      if (session.classId) {
        // Count students in the class
        const studentCount = await this.studentProfileRepository.count({
          where: { classId: session.classId },
        });
        session.studentCount = studentCount;
        (session as any).totalStudents = studentCount;
      } else {
        session.studentCount = 0;
        (session as any).totalStudents = 0;
      }
      // Convert timeSlot to 12-hour format in place, with a check for validity
      if (session.timeSlot && session.timeSlot.includes(' => ')) {
        const [startTime, endTime] = session.timeSlot.split(' => ');
        if (startTime && endTime) {
          session.timeSlot = `${this.convertTo12HourFormat(startTime)} => ${this.convertTo12HourFormat(endTime)}`;
        } else {
          this.logger.warn(
            `Malformed timeSlot for session ${session.id}: ${session.timeSlot}`,
          );
        }
      } else {
        this.logger.warn(
          `Invalid or missing timeSlot for session ${session.id}: ${session.timeSlot}`,
        );
      }
    }

    return sessions;
  }

  async findByStatus(
    status: SessionStatus,
    etablissementId?: string,
  ): Promise<Session[]> {
    const whereCondition: any = { status };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    return this.sessionRepository.find({
      where: whereCondition,
      order: { date: 'DESC', timeSlot: 'ASC' },
    });
  }

  async findByTeacherAndStatus(
    teacherId: string,
    status: SessionStatus,
    etablissementId?: string,
  ): Promise<Session[]> {
    // Convert user ID to teacher profile ID
    const teacherProfile = await this.teacherProfileRepository.findOne({
      where: { userId: teacherId },
    });

    if (!teacherProfile) {
      this.logger.warn(`Teacher profile not found for user ID: ${teacherId}`);
      return []; // Return empty array if no teacher profile found
    }

    const actualTeacherId = teacherProfile.id;

    const whereCondition: any = { teacherId: actualTeacherId, status };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    return this.sessionRepository.find({
      where: whereCondition,
      order: { date: 'DESC', timeSlot: 'ASC' },
    });
  }

  async findByTeacherAndDate(
    teacherId: string,
    date: Date,
    etablissementId?: string,
  ): Promise<Session[]> {
    // Convert user ID to teacher profile ID
    const teacherProfile = await this.teacherProfileRepository.findOne({
      where: { userId: teacherId },
    });

    if (!teacherProfile) {
      this.logger.warn(`Teacher profile not found for user ID: ${teacherId}`);
      return []; // Return empty array if no teacher profile found
    }

    const actualTeacherId = teacherProfile.id;

    const whereCondition: any = { teacherId: actualTeacherId, date };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    const sessions = await this.sessionRepository.find({
      where: whereCondition,
      relations: ['teacherProfile', 'teacherProfile.user'],
      order: { timeSlot: 'ASC' },
    });

    // Calculate student count for each session and convert timeSlot
    for (const session of sessions) {
      if (session.classId) {
        // Count students in the class
        const studentCount = await this.studentProfileRepository.count({
          where: { classId: session.classId },
        });
        session.studentCount = studentCount;
        (session as any).totalStudents = studentCount;
      } else {
        session.studentCount = 0;
        (session as any).totalStudents = 0;
      }
      // Convert timeSlot to 12-hour format in place, with a check for validity
      if (session.timeSlot && session.timeSlot.includes(' => ')) {
        const [startTime, endTime] = session.timeSlot.split(' => ');
        if (startTime && endTime) {
          session.timeSlot = `${this.convertTo12HourFormat(startTime)} => ${this.convertTo12HourFormat(endTime)}`;
        } else {
          this.logger.warn(
            `Malformed timeSlot for session ${session.id}: ${session.timeSlot}`,
          );
        }
      } else {
        this.logger.warn(
          `Invalid or missing timeSlot for session ${session.id}: ${session.timeSlot}`,
        );
      }
    }

    return sessions;
  }

  async findByTeacherAndDateRange(
    teacherId: string,
    startDate: Date,
    endDate: Date,
    etablissementId?: string,
  ): Promise<Session[]> {
    // Convert user ID to teacher profile ID
    const teacherProfile = await this.teacherProfileRepository.findOne({
      where: { userId: teacherId },
    });

    if (!teacherProfile) {
      this.logger.warn(`Teacher profile not found for user ID: ${teacherId}`);
      return []; // Return empty array if no teacher profile found
    }

    const actualTeacherId = teacherProfile.id;

    const whereCondition: any = {
      teacherId: actualTeacherId,
      date: Between(startDate, endDate),
    };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    const sessions = await this.sessionRepository.find({
      where: whereCondition,
      relations: ['teacherProfile', 'teacherProfile.user'],
      order: { date: 'ASC', timeSlot: 'ASC' },
    });

    // Calculate student count for each session and convert timeSlot
    for (const session of sessions) {
      if (session.classId) {
        // Count students in the class
        const studentCount = await this.studentProfileRepository.count({
          where: { classId: session.classId },
        });
        session.studentCount = studentCount;
        (session as any).totalStudents = studentCount;
      } else {
        session.studentCount = 0;
        (session as any).totalStudents = 0;
      }
      // Convert timeSlot to 12-hour format in place, with a check for validity
      if (session.timeSlot && session.timeSlot.includes(' => ')) {
        const [startTime, endTime] = session.timeSlot.split(' => ');
        if (startTime && endTime) {
          session.timeSlot = `${this.convertTo12HourFormat(startTime)} => ${this.convertTo12HourFormat(endTime)}`;
        } else {
          this.logger.warn(
            `Malformed timeSlot for session ${session.id}: ${session.timeSlot}`,
          );
        }
      } else {
        this.logger.warn(
          `Invalid or missing timeSlot for session ${session.id}: ${session.timeSlot}`,
        );
      }
    }

    return sessions;
  }

  async updateStatus(
    id: string,
    status: SessionStatus,
    updatedBy?: string,
    etablissementId?: string,
  ): Promise<Session> {
    try {
      const session = await this.findOne(id, etablissementId);
      session.status = status;
      if (updatedBy) {
        session.updatedBy = updatedBy;
      }
      return this.sessionRepository.save(session);
    } catch (error) {
      this.logger.error(`Error updating session status: ${error.message}`);
      throw new InternalServerErrorException('Failed to update session status');
    }
  }

  async findByClass(
    className: string,
    etablissementId?: string,
  ): Promise<Session[]> {
    const whereCondition: any = { className };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    return this.sessionRepository.find({
      where: whereCondition,
      order: { date: 'DESC', timeSlot: 'ASC' },
    });
  }

  async findByClassId(
    classId: string,
    etablissementId?: string,
  ): Promise<Session[]> {
    const whereCondition: any = { classId };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    return this.sessionRepository.find({
      where: whereCondition,
      order: { date: 'DESC', timeSlot: 'ASC' },
    });
  }

  async findByClassAndDateRange(
    className: string,
    startDate: Date,
    endDate: Date,
    etablissementId?: string,
  ): Promise<Session[]> {
    const whereCondition: any = {
      className,
      date: Between(startDate, endDate),
    };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    return this.sessionRepository.find({
      where: whereCondition,
      order: { date: 'ASC', timeSlot: 'ASC' },
    });
  }

  async findByClassIdAndDateRange(
    classId: string,
    startDate: Date,
    endDate: Date,
    etablissementId?: string,
  ): Promise<Session[]> {
    const whereCondition: any = {
      classId,
      date: Between(startDate, endDate),
    };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    return this.sessionRepository.find({
      where: whereCondition,
      order: { date: 'ASC', timeSlot: 'ASC' },
    });
  }

  async findByClassIdAndDate(
    classId: string,
    date: Date,
    etablissementId?: string,
  ): Promise<Session[]> {
    // Set the time to the beginning of the day
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);

    // Set the time to the end of the day
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);

    const whereCondition: any = {
      classId,
      date: Between(startDate, endDate),
    };

    if (etablissementId) {
      whereCondition.etablissementId = etablissementId;
    }

    return this.sessionRepository.find({
      where: whereCondition,
      order: { timeSlot: 'ASC' },
    });
  }

  async findCurrentSessionForTeacher(
    teacherId: string,
    etablissementId?: string,
  ): Promise<Session | null> {
    try {
      // Convert user ID to teacher profile ID
      const teacherProfile = await this.teacherProfileRepository.findOne({
        where: { userId: teacherId },
      });

      if (!teacherProfile) {
        this.logger.warn(`Teacher profile not found for user ID: ${teacherId}`);
        return null;
      }

      const actualTeacherId = teacherProfile.id;

      // Get current date and time
      const now = new Date();
      const currentDay = [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ][now.getDay()];

      // Format current time as HH:MM for comparison
      const currentHour = now.getHours().toString().padStart(2, '0');
      const currentMinute = now.getMinutes().toString().padStart(2, '0');
      const currentTimeString = `${currentHour}:${currentMinute}`;

      const whereCondition: any = {
        teacherId: actualTeacherId,
        date: now,
        day: currentDay,
      };

      if (etablissementId) {
        whereCondition.etablissementId = etablissementId;
      }

      // Find sessions for today
      const todaySessions = await this.sessionRepository.find({
        where: whereCondition,
      });

      // Find the current session based on time slot
      for (const session of todaySessions) {
        const [startTime, endTime] = session.timeSlot.split(' => ');

        if (this.isTimeInRange(currentTimeString, startTime, endTime)) {
          // Convert timeSlot to 12-hour format before returning
          session.timeSlot = `${this.convertTo12HourFormat(startTime)} => ${this.convertTo12HourFormat(endTime)}`;
          return session;
        }
      }

      // If no current session found, try to get from timetable service
      const timetableSession =
        await this.timetableService.getCurrentSessionForTeacher(teacherId);

      if (timetableSession) {
        // Create a new session from timetable data if it doesn't exist
        const existingSessionWhere: any = {
          teacherId: actualTeacherId,
          date: now,
          timeSlot: timetableSession.time,
          className: timetableSession.className,
        };

        if (etablissementId) {
          existingSessionWhere.etablissementId = etablissementId;
        }

        const existingSession = await this.sessionRepository.findOne({
          where: existingSessionWhere,
        });

        if (existingSession) {
          return existingSession;
        }

        // Create a new session
        const newSession = this.sessionRepository.create({
          teacherId: actualTeacherId,
          className: timetableSession.className,
          subjectName: timetableSession.subject,
          day: currentDay,
          timeSlot: timetableSession.time,
          date: now,
          status: SessionStatus.ONGOING, // Keep as ONGOING since this is a current session
          notes: 'Automatically created from timetable',
          timetableEntryId: timetableSession.id || null,
          etablissementId: etablissementId,
        });

        return this.sessionRepository.save(newSession);
      }

      return null;
    } catch (error) {
      this.logger.error(
        `Error finding current session for teacher: ${error.message}`,
      );
      throw new InternalServerErrorException('Failed to find current session');
    }
  }

  async generateSessionsFromTimetable(
    teacherId: string,
    startDate: Date,
    endDate: Date,
    createdBy?: string,
    etablissementId?: string,
  ): Promise<Session[]> {
    try {
      this.logger.log(
        `Generating sessions for teacher ${teacherId} from ${startDate} to ${endDate}`,
      );

      // Validate that startDate is not in the past
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (new Date(startDate) < today) {
        throw new BadRequestException(
          'Cannot generate sessions for dates in the past',
        );
      }

      // Get the teacher's information
      const teacher = await this.teacherService.findOne(teacherId);

      if (!teacher) {
        throw new BadRequestException('Teacher not found');
      }

      // Get the teacher profile ID (not the user ID)
      const teacherProfile = await this.teacherProfileRepository.findOne({
        where: { userId: teacherId },
      });

      if (!teacherProfile) {
        throw new BadRequestException('Teacher profile not found');
      }

      const actualTeacherId = teacherProfile.id;

      // Get the timetable data
      const timetable =
        await this.timetableService.findActiveForTeacher(teacherId);

      if (!timetable || !timetable.data || !timetable.data.scheduleData) {
        throw new BadRequestException(
          'No active timetable found for this teacher',
        );
      }

      const sessions: Session[] = [];
      const days = [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ];

      // Get class and subject repositories
      const classRepository =
        this.sessionRepository.manager.getRepository(Class);
      const subjectRepository =
        this.sessionRepository.manager.getRepository(Subject);

      // Cache for class and subject IDs to avoid repeated database lookups
      const classCache = new Map<string, string>();
      const subjectCache = new Map<string, string>();

      // Loop through each day in the date range
      for (
        let date = new Date(startDate);
        date <= endDate;
        date = new Date(date.setDate(date.getDate() + 1))
      ) {
        const dayOfWeek = days[date.getDay()];

        // Find the teacher's schedule for this day
        for (const classSchedule of timetable.data.scheduleData) {
          const daySchedule = classSchedule[dayOfWeek];

          if (!daySchedule || !Array.isArray(daySchedule)) {
            continue;
          }

          // Find sessions for this teacher
          const teacherSessions = daySchedule.filter(
            (session) => session.teacherID.toString() === teacherId.toString(),
          );

          // Get class ID if not already cached
          const className = classSchedule.class;
          let classId = classCache.get(className);

          if (!classId) {
            try {
              const classEntity = await classRepository.findOne({
                where: { name: className },
              });
              if (classEntity) {
                classId = classEntity.id;
                classCache.set(className, classId);
              }
            } catch (error) {
              void error; // Mark as used for linter
              this.logger.warn(`Could not find class with name: ${className}`);
            }
          }

          // Create a session for each time slot
          for (const timetableSession of teacherSessions) {
            // Get subject ID if not already cached
            const subjectName = timetableSession.subject;
            let subjectId = subjectCache.get(subjectName);

            if (!subjectId) {
              try {
                const subjectEntity = await subjectRepository.findOne({
                  where: { name: subjectName },
                });
                if (subjectEntity) {
                  subjectId = subjectEntity.id;
                  subjectCache.set(subjectName, subjectId);
                }
              } catch (error) {
                void error; // Mark as used for linter
                this.logger.warn(
                  `Could not find subject with name: ${subjectName}`,
                );
              }
            }

            const sessionData: Partial<Session> = {
              teacherId: actualTeacherId,
              teacherName: `${teacher.firstname} ${teacher.lastname}`,
              className: className,
              classId: classId || null,
              subjectName: subjectName,
              subjectId: subjectId || null,
              day: dayOfWeek,
              timeSlot: timetableSession.time,
              date: new Date(date),
              status: SessionStatus.PENDING, // Set initial status to PENDING
              timetableEntryId: timetableSession.id || null,
              createdBy,
              etablissementId: etablissementId || teacher.etablissementId, // Use provided etablissementId or fallback to teacher's
              attendanceTaken: false, // Initialize attendance tracking
              studentCount: 0, // Will be updated after finding students
              presentCount: 0,
              absentCount: 0,
              lateCount: 0,
              leftEarlyCount: 0,
            };

            const session = this.sessionRepository.create(sessionData);
            sessions.push(session);
          }
        }
      }

      // Save all sessions first to get their IDs
      const savedSessions = await this.sessionRepository.save(sessions);

      // Now create attendance records for each session
      for (const session of savedSessions) {
        await this.createAttendanceRecordsForSession(session);
      }

      return savedSessions;
    } catch (error) {
      this.logger.error(
        `Error generating sessions from timetable: ${error.message}`,
      );
      throw new InternalServerErrorException('Failed to generate sessions');
    }
  }

  /**
   * Create attendance records for all students in a class for a specific session
   * @param session The session to create attendance records for
   */
  private async createAttendanceRecordsForSession(
    session: Session,
  ): Promise<void> {
    try {
      // Skip if no classId is available
      if (!session.classId) {
        this.logger.warn(
          `No class ID for session ${session.id}, skipping attendance record creation`,
        );
        return;
      }

      // Find all students in this class
      const students = await this.studentProfileRepository.find({
        where: { classId: session.classId },
      });

      if (students.length === 0) {
        this.logger.warn(`No students found for class ID ${session.classId}`);
        return;
      }

      this.logger.log(
        `Found ${students.length} students for class ID ${session.classId}`,
      );

      // Update the session with the student count
      await this.sessionRepository.update(session.id, {
        studentCount: students.length,
      });

      // Create attendance records for each student
      const attendanceData = students.map((student) => {
        // Create a base attendance record object
        const record: any = {
          studentId: student.id,
          sessionId: session.id,
          className: session.className,
          subjectName: session.subjectName,
          day: session.day,
          timeSlot: session.timeSlot,
          date: session.date,
          status: null, // No status yet - will be updated when attendance is taken
          createdBy: session.createdBy,
          etablissementId: session.etablissementId, // Add etablissementId here
        };

        return record;
      });

      // Create and save attendance records
      const attendanceRecords =
        this.attendanceRepository.create(attendanceData);
      await this.attendanceRepository.save(attendanceRecords);

      this.logger.log(
        `Created ${attendanceRecords.length} attendance records for session ${session.id}`,
      );
    } catch (error) {
      this.logger.error(
        `Error creating attendance records for session ${session.id}: ${error.message}`,
      );
      // Don't throw the error - we don't want to fail the entire session generation process
      // if attendance record creation fails for one session
    }
  }

  /**
   * Update attendance statistics for a session
   * This should be called whenever attendance records are updated
   * @param sessionId The ID of the session to update statistics for
   */
  async updateSessionAttendanceStatistics(sessionId: string): Promise<Session> {
    try {
      this.logger.log(
        `Updating attendance statistics for session ${sessionId}`,
      );

      // Get all attendance records for this session
      const attendanceRecords = await this.attendanceRepository.find({
        where: { sessionId },
      });

      if (attendanceRecords.length === 0) {
        this.logger.warn(
          `No attendance records found for session ${sessionId}`,
        );
        return this.findOne(sessionId);
      }

      // Count the number of students with each status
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

      // Check if all students have a status (not null)
      const allStatusesSet = attendanceRecords.every(
        (record) => record.status !== null,
      );

      // Update the session with the new statistics
      await this.sessionRepository.update(sessionId, {
        presentCount,
        absentCount,
        lateCount,
        leftEarlyCount,
        attendanceTaken: allStatusesSet,
        status: allStatusesSet ? SessionStatus.REPORTED : SessionStatus.ONGOING,
      });

      this.logger.log(`Updated attendance statistics for session ${sessionId}:
        Present: ${presentCount},
        Absent: ${absentCount},
        Late: ${lateCount},
        Left Early: ${leftEarlyCount},
        All Statuses Set: ${allStatusesSet}`);

      return this.findOne(sessionId);
    } catch (error) {
      this.logger.error(
        `Error updating attendance statistics for session ${sessionId}: ${error.message}`,
      );
      throw new InternalServerErrorException(
        'Failed to update attendance statistics',
      );
    }
  }

  private isTimeInRange(
    currentTime: string,
    startTime: string,
    endTime: string,
  ): boolean {
    // Convert all times to minutes since midnight for easy comparison
    const currentMinutes = this.timeToMinutes(currentTime);
    const startMinutes = this.timeToMinutes(startTime);
    const endMinutes = this.timeToMinutes(endTime);

    // Subtract 1 hour (60 minutes) from the end time to deactivate the session 1 hour before it ends
    const adjustedEndMinutes = endMinutes - 60;

    // Check if current time is within the range (inclusive of start, exclusive of adjusted end)
    return (
      currentMinutes >= startMinutes && currentMinutes < adjustedEndMinutes
    );
  }

  private timeToMinutes(timeString: string): number {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Converts a 24-hour time string (HH:MM) to a 12-hour format (H AM/PM or HH:MM AM/PM).
   * @param time24h The time string in 24-hour format (e.g., "08:00", "15:30").
   * @returns The time string in 12-hour format (e.g., "8 AM", "3:30 PM").
   */
  private convertTo12HourFormat(time24h: string): string {
    // Split the time string by ':' and parse as numbers
    const parts = time24h.split(':').map(Number);
    const hours = parts[0];
    const minutes = parts[1] || 0; // Default minutes to 0 if not provided

    if (
      isNaN(hours) ||
      isNaN(minutes) ||
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      this.logger.error(
        `Invalid time format received by convertTo12HourFormat: ${time24h}`,
      );
      return time24h; // Return original string or handle as appropriate
    }

    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12; // Convert 0 (midnight) or 12 (noon) to 12
    const formattedMinutes = minutes.toString().padStart(2, '0');

    if (minutes === 0) {
      return `${hour12} ${ampm}`;
    } else {
      return `${hour12}:${formattedMinutes} ${ampm}`;
    }
  }

  /**
   * Parse a time slot string (e.g., "08:00 => 08:45") into start and end times
   * @param timeSlot The time slot string in format "HH:MM => HH:MM"
   * @param date Optional date to set the hours and minutes on (defaults to today)
   * @returns Object containing startTime and endTime as Date objects
   */
  parseTimeSlot(
    timeSlot: string,
    date?: Date,
  ): { startTime: Date; endTime: Date } {
    // Use provided date or create a new one for today
    const baseDate = date ? new Date(date) : new Date();

    // Reset the time part to start of day
    baseDate.setHours(0, 0, 0, 0);

    const [startStr, endStr] = timeSlot.split(' => ');

    const startTime = new Date(baseDate);
    const [startHour, startMinute] = startStr.split(':').map(Number);
    startTime.setHours(startHour, startMinute, 0, 0);

    const endTime = new Date(baseDate);
    const [endHour, endMinute] = endStr.split(':').map(Number);
    endTime.setHours(endHour, endMinute, 0, 0);

    return { startTime, endTime };
  }

  async generateSessionsFromTimetableForAllTeachers(
    timetableId: string,
    startDate: Date,
    endDate: Date,
    createdBy?: string,
    useTeacherNames: boolean = false,
    etablissementId?: string,
  ): Promise<Session[]> {
    try {
      this.logger.log(
        `Generating sessions for all teachers from timetable ${timetableId} from ${startDate} to ${endDate}`,
      );
      this.logger.log(`Using teacher names: ${useTeacherNames}`);

      // Validate that startDate is not in the past
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (new Date(startDate) < today) {
        throw new BadRequestException(
          'Cannot generate sessions for dates in the past',
        );
      }

      // Get the timetable data
      const timetable = await this.timetableService.findOne(timetableId);

      if (!timetable || !timetable.data || !timetable.data.scheduleData) {
        throw new BadRequestException(
          'Timetable not found or has invalid data',
        );
      }

      const sessions: Session[] = [];
      const days = [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ];

      // Get class and subject repositories
      const classRepository =
        this.sessionRepository.manager.getRepository(Class);
      const subjectRepository =
        this.sessionRepository.manager.getRepository(Subject);

      // Cache for class and subject IDs to avoid repeated database lookups
      const classCache = new Map<string, string>();
      const subjectCache = new Map<string, string>();

      // Get all teachers
      const teachers = await this.teacherService.findAll();
      const teacherMap = new Map(
        teachers.map((t) => [t.id, `${t.firstname} ${t.lastname}`]),
      );

      // Create a map of teacher names to IDs for the teacher name approach
      const teacherNameMap = new Map();
      teachers.forEach((teacher) => {
        const fullName = `${teacher.firstname} ${teacher.lastname}`;
        teacherNameMap.set(fullName.toLowerCase(), teacher.id);
      });

      this.logger.log(`Found ${teachers.length} teachers in the database`);

      // Loop through each day in the date range
      for (
        let date = new Date(startDate);
        date <= endDate;
        date = new Date(date.setDate(date.getDate() + 1))
      ) {
        const dayOfWeek = days[date.getDay()];

        // Process each class in the timetable
        for (const classSchedule of timetable.data.scheduleData) {
          const daySchedule = classSchedule[dayOfWeek];

          if (!daySchedule || !Array.isArray(daySchedule)) {
            continue;
          }

          // Get class ID if not already cached
          const className = classSchedule.class;
          let classId = classCache.get(className);

          if (!classId) {
            try {
              const classEntity = await classRepository.findOne({
                where: { name: className },
              });
              if (classEntity) {
                classId = classEntity.id;
                classCache.set(className, classId);
                this.logger.log(`Found class ID for ${className}: ${classId}`);
              }
            } catch (error) {
              void error; // Mark as used for linter
              this.logger.warn(`Could not find class with name: ${className}`);
            }
          }

          // Create a session for each time slot
          for (const timetableSession of daySchedule) {
            try {
              // Prioritize teacher ID over name
              let teacherId = timetableSession.teacherID;
              let teacherName = 'Unknown Teacher';

              // Validate the teacher ID is a valid UUID
              if (!this.isValidUUID(teacherId)) {
                this.logger.warn(
                  `Invalid teacher ID (not a UUID): ${teacherId}`,
                );

                // Only try to find by name as a fallback if useTeacherNames is true
                if (useTeacherNames && timetableSession.teacher) {
                  const teacherFullName = timetableSession.teacher
                    .toLowerCase()
                    .trim();

                  // Try to find the teacher by exact full name match
                  if (teacherNameMap.has(teacherFullName)) {
                    teacherId = teacherNameMap.get(teacherFullName);
                    this.logger.log(
                      `Found teacher by name as fallback: ${timetableSession.teacher} -> ${teacherId}`,
                    );
                  } else {
                    this.logger.warn(
                      `Could not find teacher by name: ${timetableSession.teacher}`,
                    );
                    // Skip this session if we can't find a valid teacher ID
                    continue;
                  }
                } else {
                  // Skip this session if the ID is invalid and we're not using names
                  continue;
                }
              }

              // Get the teacher name from the map using the ID
              teacherName = teacherMap.get(teacherId) || 'Unknown Teacher';
              this.logger.log(
                `Using teacher ID: ${teacherId}, Name: ${teacherName}`,
              );

              // Convert user ID to teacher profile ID
              const teacherProfile =
                await this.teacherProfileRepository.findOne({
                  where: { userId: teacherId },
                });

              if (!teacherProfile) {
                this.logger.warn(
                  `Teacher profile not found for user ID: ${teacherId}`,
                );
                continue; // Skip this session if no teacher profile found
              }

              const actualTeacherId = teacherProfile.id;

              // Check if a session already exists for this slot
              const existingSession = await this.sessionRepository.findOne({
                where: {
                  teacherId: actualTeacherId,
                  className: classSchedule.class || '',
                  date: new Date(date),
                  timeSlot: timetableSession.time,
                },
              });

              if (existingSession) {
                this.logger.debug(
                  `Session already exists for ${teacherName} on ${date} at ${timetableSession.time}`,
                );
                continue;
              }

              // Get subject ID if not already cached
              const subjectName = timetableSession.subject;
              let subjectId = subjectCache.get(subjectName);

              if (!subjectId) {
                try {
                  const subjectEntity = await subjectRepository.findOne({
                    where: { name: subjectName },
                  });
                  if (subjectEntity) {
                    subjectId = subjectEntity.id;
                    subjectCache.set(subjectName, subjectId);
                    this.logger.log(
                      `Found subject ID for ${subjectName}: ${subjectId}`,
                    );
                  }
                } catch (error) {
                  void error; // Mark as used for linter
                  this.logger.warn(
                    `Could not find subject with name: ${subjectName}`,
                  );
                }
              }

              // Check if timetableSession.id is a valid UUID
              let timetableEntryId = null;
              if (
                timetableSession.id &&
                this.isValidUUID(timetableSession.id)
              ) {
                timetableEntryId = timetableSession.id;
              }

              const sessionData: Partial<Session> = {
                teacherId: actualTeacherId,
                teacherName,
                className: classSchedule.class,
                classId: classId || timetableSession.classId || null,
                subjectName: subjectName,
                subjectId: subjectId || timetableSession.subjectId || null,
                day: dayOfWeek,
                timeSlot: timetableSession.time,
                date: new Date(date),
                status: SessionStatus.PENDING, // Set a default status instead of null
                timetableEntryId: timetableEntryId,
                createdBy,
                etablissementId:
                  etablissementId || teacherProfile.etablissementId, // Use provided etablissementId or fallback to teacher's
              };

              const session = this.sessionRepository.create(sessionData);
              sessions.push(session);
            } catch (error) {
              this.logger.error(
                `Error processing session for ${timetableSession.teacher || 'unknown teacher'}: ${error.message}`,
              );
              // Continue with the next session instead of failing the whole process
              continue;
            }
          }
        }
      }

      // Save all sessions first to get their IDs
      this.logger.log(`Generated ${sessions.length} sessions`);
      const savedSessions = await this.sessionRepository.save(sessions);

      // Now create attendance records for each session
      for (const session of savedSessions) {
        await this.createAttendanceRecordsForSession(session);
      }

      return savedSessions;
    } catch (error) {
      this.logger.error(
        `Error generating sessions for all teachers: ${error.message}`,
      );
      throw new InternalServerErrorException(
        `Failed to generate sessions: ${error.message}`,
      );
    }
  }

  // Helper method to check if a string is a valid UUID
  private isValidUUID(str: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(str);
  }

  /**
   * Find all sessions with advanced filtering options
   * @param page Page number (0-based)
   * @param limit Number of items per page
   * @param status Optional status filter
   * @param teacherId Optional teacher ID filter
   * @param date Optional single date filter
   * @param startDate Optional start date for range filter
   * @param endDate Optional end date for range filter
   * @param classId Optional class ID filter
   * @param search Optional search term for teacher/class/subject names
   * @returns Sessions with pagination metadata
   */
  async findAllWithAdvancedFilters(
    page = 0,
    limit = 10,
    status?: SessionStatus,
    teacherId?: string,
    date?: Date,
    startDate?: Date,
    endDate?: Date,
    classId?: string,
    search?: string,
    etablissementId?: string,
  ): Promise<{
    items: Session[];
    meta: {
      totalItems: number;
      itemsPerPage: number;
      totalPages: number;
      currentPage: number;
    };
  }> {
    try {
      // Build the query conditions
      const where: any = {};

      if (status !== undefined) {
        where.status = status;
      }

      if (teacherId) {
        where.teacherId = teacherId;
      }

      if (classId) {
        where.classId = classId;
      }

      if (etablissementId) {
        where.etablissementId = etablissementId;
      }

      // Build query with relations
      const queryBuilder = this.sessionRepository
        .createQueryBuilder('session')
        .leftJoinAndSelect('session.teacher', 'teacher')
        .leftJoinAndSelect('teacher.user', 'user')
        .leftJoinAndSelect('session.class', 'class')
        .leftJoinAndSelect('session.subject', 'subject');

      // Apply basic filters
      if (status !== undefined) {
        queryBuilder.andWhere('session.status = :status', { status });
      }

      if (teacherId) {
        queryBuilder.andWhere('session.teacherId = :teacherId', { teacherId });
      }

      if (classId) {
        queryBuilder.andWhere('session.classId = :classId', { classId });
      }

      if (etablissementId) {
        queryBuilder.andWhere('session.etablissementId = :etablissementId', {
          etablissementId,
        });
      }

      // Handle date filtering (single date takes precedence over date range)
      if (date) {
        // Set the time to the beginning of the day
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);

        // Set the time to the end of the day
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);

        queryBuilder.andWhere(
          'session.date BETWEEN :startOfDay AND :endOfDay',
          {
            startOfDay,
            endOfDay,
          },
        );
      } else if (startDate && endDate) {
        // Use date range if no single date is specified
        const rangeStart = new Date(startDate);
        rangeStart.setHours(0, 0, 0, 0);

        const rangeEnd = new Date(endDate);
        rangeEnd.setHours(23, 59, 59, 999);

        queryBuilder.andWhere(
          'session.date BETWEEN :rangeStart AND :rangeEnd',
          {
            rangeStart,
            rangeEnd,
          },
        );
      } else if (startDate) {
        // Only start date provided
        const rangeStart = new Date(startDate);
        rangeStart.setHours(0, 0, 0, 0);
        queryBuilder.andWhere('session.date >= :rangeStart', { rangeStart });
      } else if (endDate) {
        // Only end date provided
        const rangeEnd = new Date(endDate);
        rangeEnd.setHours(23, 59, 59, 999);
        queryBuilder.andWhere('session.date <= :rangeEnd', { rangeEnd });
      }

      // Handle search functionality
      if (search && search.trim()) {
        const searchTerm = `%${search.trim().toLowerCase()}%`;
        queryBuilder.andWhere(
          '(LOWER(user.firstname) LIKE :search OR LOWER(user.lastname) LIKE :search OR LOWER(class.name) LIKE :search OR LOWER(subject.name) LIKE :search)',
          { search: searchTerm },
        );
      }

      // Get total count
      const totalItems = await queryBuilder.getCount();
      const totalPages = Math.ceil(totalItems / limit);

      // Apply pagination and ordering
      const items = await queryBuilder
        .orderBy('session.date', 'ASC')
        .addOrderBy('session.timeSlot', 'ASC')
        .skip(page * limit)
        .take(limit)
        .getMany();

      return {
        items,
        meta: {
          totalItems,
          itemsPerPage: limit,
          totalPages,
          currentPage: page,
        },
      };
    } catch (error) {
      this.logger.error('Error in findAllWithAdvancedFilters:', error);
      throw error;
    }
  }

  /**
   * Find all sessions with pagination and filtering options
   * @param page Page number (0-based)
   * @param limit Number of items per page
   * @param status Optional status filter
   * @param teacherId Optional teacher ID filter
   * @param date Optional date filter
   * @returns Sessions with pagination metadata
   */
  async findAllWithPagination(
    page = 0,
    limit = 10,
    status?: SessionStatus,
    teacherId?: string,
    date?: Date,
    etablissementId?: string,
  ): Promise<{
    items: Session[];
    meta: {
      totalItems: number;
      itemsPerPage: number;
      totalPages: number;
      currentPage: number;
    };
  }> {
    try {
      // Build the query conditions
      const where: any = {};

      if (status !== undefined) {
        where.status = status;
      }

      if (teacherId) {
        where.teacherId = teacherId;
      }

      if (etablissementId) {
        where.etablissementId = etablissementId;
      }

      if (date) {
        // Set the time to the beginning of the day
        const startDate = new Date(date);
        startDate.setHours(0, 0, 0, 0);

        // Set the time to the end of the day
        const endDate = new Date(date);
        endDate.setHours(23, 59, 59, 999);

        where.date = Between(startDate, endDate);
      }

      // Get the total count
      const totalItems = await this.sessionRepository.count({ where });

      // Calculate total pages
      const totalPages = Math.ceil(totalItems / limit);

      // Get the sessions for the current page
      const items = await this.sessionRepository.find({
        where,
        skip: page * limit,
        take: limit,
        order: { date: 'DESC', timeSlot: 'ASC' },
        relations: ['teacher', 'teacher.user'],
      });

      return {
        items,
        meta: {
          totalItems,
          itemsPerPage: limit,
          totalPages,
          currentPage: page,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error finding sessions with pagination: ${error.message}`,
      );
      throw new InternalServerErrorException('Failed to find sessions');
    }
  }

  /**
   * Get session statistics
   * @param startDate Optional start date for filtering
   * @param endDate Optional end date for filtering
   * @returns Session statistics
   */
  async getSessionStatistics(
    startDate?: Date,
    endDate?: Date,
    etablissementId?: string,
  ): Promise<{
    total: number;
    byStatus: Record<string, number>;
    byTeacher: Array<{
      teacherId: string;
      teacherName: string;
      total: number;
      reported: number;
      notReported: number;
      canceled: number;
      reportingRate: number;
    }>;
  }> {
    try {
      // Build the query conditions
      const where: any = {};

      if (etablissementId) {
        where.etablissementId = etablissementId;
      }

      if (startDate && endDate) {
        where.date = Between(startDate, endDate);
      } else if (startDate) {
        where.date = MoreThanOrEqual(startDate);
      } else if (endDate) {
        where.date = LessThanOrEqual(endDate);
      }

      // Get all sessions matching the criteria
      // Use try/catch to handle potential database errors
      let sessions: Session[] = [];
      try {
        // First try to fetch with relations
        try {
          sessions = await this.sessionRepository.find({
            where,
            relations: ['teacher', 'teacher.user'],
          });
        } catch (relationError) {
          this.logger.error(`Error with relations: ${relationError.message}`);
          // If relations fail, try without relations
          sessions = await this.sessionRepository.find({
            where,
          });
        }
      } catch (dbError) {
        this.logger.error(
          `Database error when fetching sessions: ${dbError.message}`,
        );
        // Return empty statistics instead of throwing an error
        return {
          total: 0,
          byStatus: {},
          byTeacher: [],
        };
      }

      // Calculate statistics
      const total = sessions.length;

      // Count by status
      const byStatus: Record<string, number> = {};
      // Initialize all status counts to 0
      for (const status of Object.values(SessionStatus)) {
        byStatus[status] = 0;
      }
      byStatus['null'] = 0;

      // Now count the actual statuses
      for (const session of sessions) {
        if (session.status === null || session.status === undefined) {
          byStatus['null']++;
        } else if (Object.values(SessionStatus).includes(session.status)) {
          byStatus[session.status]++;
        }
      }

      // Group by teacher
      const teacherMap = new Map<
        string,
        {
          teacherId: string;
          teacherName: string;
          total: number;
          reported: number;
          notReported: number;
          canceled: number;
        }
      >();

      for (const session of sessions) {
        // Skip sessions without a teacher ID
        if (!session.teacherId) continue;

        // Safely access nested properties
        let teacherName = 'Unknown Teacher';
        try {
          if (
            session.teacher &&
            session.teacher.user &&
            session.teacher.user.fullName
          ) {
            teacherName = session.teacher.user.fullName;
          } else if (session.teacherName) {
            teacherName = session.teacherName;
          }
        } catch (error) {
          this.logger.warn(
            `Error accessing teacher name for session ${session.id}: ${error.message}`,
          );
        }

        if (!teacherMap.has(session.teacherId)) {
          teacherMap.set(session.teacherId, {
            teacherId: session.teacherId,
            teacherName,
            total: 0,
            reported: 0,
            notReported: 0,
            canceled: 0,
          });
        }

        const teacherStats = teacherMap.get(session.teacherId)!;
        teacherStats.total++;

        // Safely check session status
        if (session.status === SessionStatus.REPORTED) {
          teacherStats.reported++;
        } else if (session.status === SessionStatus.NOT_REPORTED) {
          teacherStats.notReported++;
        } else if (session.status === SessionStatus.CANCELED) {
          teacherStats.canceled++;
        }
      }

      // Convert to array and calculate reporting rate
      const byTeacher = Array.from(teacherMap.values()).map((stats) => {
        const reportableTotal = stats.reported + stats.notReported;
        const reportingRate =
          reportableTotal > 0 ? (stats.reported / reportableTotal) * 100 : 0;

        return {
          ...stats,
          reportingRate: parseFloat(reportingRate.toFixed(2)),
        };
      });

      // Sort by reporting rate descending
      byTeacher.sort((a, b) => b.reportingRate - a.reportingRate);

      return {
        total,
        byStatus,
        byTeacher,
      };
    } catch (error) {
      this.logger.error(`Error getting session statistics: ${error.message}`);
      this.logger.error(error.stack);

      // Return empty statistics instead of throwing an error
      return {
        total: 0,
        byStatus: Object.values(SessionStatus).reduce(
          (acc, status) => {
            acc[status] = 0;
            return acc;
          },
          {} as Record<string, number>,
        ),
        byTeacher: [],
      };
    }
  }

  /**
   * Mark a teacher as absent for a session and optionally cancel all sessions for the day
   * @param id Session ID
   * @param teacherAbsenceDto Teacher absence data
   * @returns The updated session
   */
  async markTeacherAbsent(
    id: string,
    teacherAbsenceDto: TeacherAbsenceDto,
    etablissementId?: string,
  ): Promise<Session> {
    try {
      this.logger.log(`Marking teacher as absent for session ${id}`);

      // Find the session
      const session = await this.findOne(id, etablissementId);

      // Update the session status to CANCELED
      session.status = SessionStatus.CANCELED;
      session.notes = teacherAbsenceDto.reason || 'Teacher absent';

      if (teacherAbsenceDto.updatedBy) {
        session.updatedBy = teacherAbsenceDto.updatedBy;
      }

      // Save the updated session
      const updatedSession = await this.sessionRepository.save(session);

      // If requested, cancel all sessions for this teacher on this day
      if (teacherAbsenceDto.cancelAllDaySessions) {
        const sessionDate = teacherAbsenceDto.date || session.date;

        await this.cancelAllSessionsForTeacherOnDate(
          session.teacherId,
          sessionDate,
          teacherAbsenceDto.reason,
          teacherAbsenceDto.updatedBy,
        );
      }

      return updatedSession;
    } catch (error) {
      this.logger.error(`Error marking teacher as absent: ${error.message}`);
      throw new InternalServerErrorException(
        'Failed to mark teacher as absent',
      );
    }
  }

  /**
   * Cancel all sessions for a teacher on a specific date
   * @param teacherId Teacher ID
   * @param date Date for which to cancel sessions
   * @param reason Optional reason for cancellation
   * @param updatedBy Optional ID of the user who canceled the sessions
   */
  async cancelAllSessionsForTeacherOnDate(
    teacherId: string,
    date: Date,
    reason?: string,
    updatedBy?: string,
    etablissementId?: string,
  ): Promise<void> {
    try {
      this.logger.log(
        `Canceling all sessions for teacher ${teacherId} on ${date}`,
      );

      // Set the time to the beginning of the day
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);

      // Set the time to the end of the day
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);

      const whereCondition: any = {
        teacherId,
        date: Between(startDate, endDate),
        status: Not(Equal(SessionStatus.CANCELED)),
      };

      if (etablissementId) {
        whereCondition.etablissementId = etablissementId;
      }

      // Find all sessions for this teacher on this date that are not already canceled
      const sessions = await this.sessionRepository.find({
        where: whereCondition,
      });

      this.logger.log(`Found ${sessions.length} sessions to cancel`);

      // Update all sessions to CANCELED
      for (const session of sessions) {
        session.status = SessionStatus.CANCELED;
        session.notes = reason || 'Teacher absent';
        if (updatedBy) {
          session.updatedBy = updatedBy;
        }
      }

      // Save all updated sessions
      if (sessions.length > 0) {
        await this.sessionRepository.save(sessions);
      }
    } catch (error) {
      this.logger.error(`Error canceling sessions: ${error.message}`);
      throw new InternalServerErrorException('Failed to cancel sessions');
    }
  }

  /**
   * Get students enrolled in a specific session
   * @param sessionId The ID of the session
   * @returns Array of students enrolled in the session
   */
  async getStudentsForSession(
    sessionId: string,
    etablissementId?: string,
  ): Promise<any[]> {
    try {
      // First, find the session to get the class ID
      const whereCondition: any = { id: sessionId };

      if (etablissementId) {
        whereCondition.etablissementId = etablissementId;
      }

      const session = await this.sessionRepository.findOne({
        where: whereCondition,
      });

      if (!session) {
        throw new NotFoundException(`Session with ID "${sessionId}" not found`);
      }

      if (!session.classId) {
        this.logger.warn(`Session ${sessionId} has no class ID`);
        return [];
      }

      // Find all students in this class
      const students = await this.studentProfileRepository.find({
        where: { classId: session.classId },
        relations: ['user'], // Include user data for student details
      });

      // Transform the data to match the expected frontend format
      const transformedStudents = students.map((studentProfile) => ({
        id: studentProfile.userId, // Use userId as the real student ID for attendance, as requested by frontend
        userId: studentProfile.userId, // Keep userId for reference
        firstName: studentProfile.user?.firstname || '',
        lastName: studentProfile.user?.lastname || '',
        email: studentProfile.user?.email || '',
        rollNumber: studentProfile.gradeLevel || '', // Use gradeLevel as rollNumber for now
        classId: studentProfile.classId,
        className: session.className,
      }));

      this.logger.log(
        `Found ${transformedStudents.length} students for session ${sessionId} in class ${session.className}`,
      );
      return transformedStudents;
    } catch (error) {
      this.logger.error(`Error getting students for session: ${error.message}`);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to get students for session',
      );
    }
  }

  /**
   * Get a student profile by their user ID.
   * @param userId The user ID of the student.
   * @returns The student profile.
   */
  async getStudentProfileByUserId(
    userId: string,
  ): Promise<StudentProfile | null> {
    try {
      const studentProfile = await this.studentProfileRepository.findOne({
        where: { userId: userId },
      });
      return studentProfile;
    } catch (error) {
      this.logger.error(
        `Error getting student profile by user ID ${userId}: ${error.message}`,
      );
      throw new InternalServerErrorException(
        `Failed to get student profile for user ID: ${userId}`,
      );
    }
  }
}
