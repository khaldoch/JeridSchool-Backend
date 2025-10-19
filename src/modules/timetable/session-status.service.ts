import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Session, SessionStatus } from './entities/session.entity';
import { Attendance } from '../attendance/entities/attendance.entity';
import { DashboardGateway } from '../dashboard/dashboard.gateway';

/**
 * Service responsible for determining and updating session statuses
 * based on time and attendance records.
 */
@Injectable()
export class SessionStatusService {
  private readonly logger = new Logger(SessionStatusService.name);

  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    @Inject(forwardRef(() => DashboardGateway))
    private readonly dashboardGateway: DashboardGateway,
  ) {}

  /**
   * Determine the appropriate status for a session based on current time and attendance records
   * @param session The session to determine status for
   * @param etablissementId The establishment ID to filter by
   * @returns The determined status (PENDING, ONGOING, REPORTED, NOT_REPORTED, or CANCELED)
   */
  async determineSessionStatus(
    session: Session,
    etablissementId?: string,
  ): Promise<SessionStatus> {
    try {
      // Verify establishment ID if provided
      if (etablissementId && session.etablissementId !== etablissementId) {
        this.logger.warn(
          `Session ${session.id} does not belong to establishment ${etablissementId}`,
        );
        return session.status || SessionStatus.PENDING;
      }

      // Get current date and time in UTC (more robust way)
      const now = new Date(
        Date.UTC(
          new Date().getUTCFullYear(),
          new Date().getUTCMonth(),
          new Date().getUTCDate(),
          new Date().getUTCHours(),
          new Date().getUTCMinutes(),
          new Date().getUTCSeconds(),
          new Date().getUTCMilliseconds(),
        ),
      );
      const sessionDate = new Date(session.date);
      const { startTime, endTime } = this.parseTimeSlot(
        session.timeSlot,
        sessionDate,
      );

      this.logger.debug(`Determining status for session ${session.id}:`, {
        sessionDate: sessionDate.toISOString(),
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        currentTime: now.toISOString(),
        timeDiffToStartMs: startTime.getTime() - now.getTime(),
        timeDiffToStartMinutes: Math.round(
          (startTime.getTime() - now.getTime()) / 60000,
        ),
        timeDiffToEndMs: endTime.getTime() - now.getTime(),
        timeDiffToEndMinutes: Math.round(
          (endTime.getTime() - now.getTime()) / 60000,
        ),
        currentStatus: session.status,
        etablissementId: session.etablissementId,
      });

      // If session is already canceled, keep it canceled
      if (session.status === SessionStatus.CANCELED) {
        return SessionStatus.CANCELED;
      }

      // Check if attendance has been recorded for this session
      const attendanceExists = await this.hasAttendanceRecords(
        session.id,
        etablissementId,
      );
      if (attendanceExists) {
        this.logger.debug(
          `Session ${session.id} has attendance records, marking as REPORTED`,
        );
        return SessionStatus.REPORTED;
      }

      // Determine status based on time with more precise logic
      const timeDiffToStart = startTime.getTime() - now.getTime();
      const timeDiffToEnd = endTime.getTime() - now.getTime();
      
      // Subtract 1 hour (60 minutes * 60 seconds * 1000 milliseconds) from the end time
      // to deactivate the session 1 hour before it ends
      const adjustedTimeDiffToEnd = timeDiffToEnd - 60 * 60 * 1000;

      if (timeDiffToStart > 0) {
        // Session hasn't started yet
        this.logger.debug(
          `Session ${session.id} is scheduled (starts in ${Math.round(timeDiffToStart / 60000)} minutes)`,
        );
        return SessionStatus.PENDING;
      } else if (adjustedTimeDiffToEnd > 0) {
        // Session is currently ongoing (adjusted to end 1 hour early)
        this.logger.debug(
          `Session ${session.id} is ongoing (ends in ${Math.round(adjustedTimeDiffToEnd / 60000)} minutes, adjusted by -1 hour)`,
        );
        return SessionStatus.ONGOING;
      } else {
        // Session has ended without attendance (adjusted to end 1 hour early)
        this.logger.debug(
          `Session ${session.id} has ended without attendance (ended ${Math.round(-adjustedTimeDiffToEnd / 60000)} minutes ago, adjusted by -1 hour)`,
        );
        return SessionStatus.NOT_REPORTED;
      }
    } catch (error) {
      this.logger.error(
        `Error determining status for session ${session.id}: ${error.message}`,
      );
      return session.status || SessionStatus.PENDING;
    }
  }

  /**
   * Update the status of a session based on current time and attendance records
   * @param session The session to update
   * @param etablissementId The establishment ID to filter by
   * @returns The updated session
   */
  async updateSessionStatus(
    session: Session,
    etablissementId?: string,
  ): Promise<Session> {
    // Verify establishment ID if provided
    if (etablissementId && session.etablissementId !== etablissementId) {
      this.logger.warn(
        `Cannot update session ${session.id} - does not belong to establishment ${etablissementId}`,
      );
      return session;
    }

    const oldStatus = session.status;
    const newStatus = await this.determineSessionStatus(
      session,
      etablissementId,
    );

    // Only update if the status has changed
    if (newStatus !== oldStatus) {
      this.logger.log(
        `Session ${session.id} status changed from ${oldStatus} to ${newStatus}`,
      );

      session.status = newStatus;
      session.updatedAt = new Date();

      const updatedSession = await this.sessionRepository.save(session);

      // Broadcast the status change to connected clients
      await this.broadcastSessionStatusUpdate(updatedSession, oldStatus);

      return updatedSession;
    }

    return session;
  }

  /**
   * Broadcast session status update to connected clients via WebSocket
   * @param session The updated session
   * @param oldStatus The previous status
   */
  private async broadcastSessionStatusUpdate(
    session: Session,
    oldStatus: SessionStatus,
  ): Promise<void> {
    try {
      const statusUpdate = {
        sessionId: session.id,
        oldStatus,
        newStatus: session.status,
        timestamp: new Date().toISOString(),
        sessionData: {
          id: session.id,
          className: session.className,
          subjectName: session.subjectName,
          date: session.date,
          timeSlot: session.timeSlot,
          status: session.status,
          teacherId: session.teacherId,
        },
      };

      // Broadcast to all connected clients (teachers, admins)
      this.dashboardGateway.broadcastSessionStatusUpdate?.(statusUpdate);

      this.logger.debug(
        `Broadcasted session status update for session ${session.id}`,
      );
    } catch (error) {
      this.logger.error(
        `Error broadcasting session status update: ${error.message}`,
      );
    }
  }

  /**
   * Broadcast multiple session status updates at once
   * @param statusUpdates Array of status update objects
   */
  async broadcastBatchStatusUpdates(statusUpdates: any[]): Promise<void> {
    try {
      if (statusUpdates.length === 0) {
        return;
      }

      // Broadcast batch updates to all connected clients
      this.dashboardGateway.broadcastBatchSessionStatusUpdates?.(statusUpdates);

      this.logger.debug(
        `Broadcasted batch session status updates for ${statusUpdates.length} sessions`,
      );
    } catch (error) {
      this.logger.error(
        `Error broadcasting batch session status updates: ${error.message}`,
      );
    }
  }

  /**
   * Check if a session has any attendance records
   * @param sessionId The ID of the session to check
   * @param etablissementId The establishment ID to filter by
   * @returns True if attendance records exist, false otherwise
   */
  async hasAttendanceRecords(
    sessionId: string,
    etablissementId?: string,
  ): Promise<boolean> {
    try {
      // Use query builder to explicitly specify the column name and add establishment filter
      const queryBuilder = this.attendanceRepository
        .createQueryBuilder('attendance')
        .where('attendance.sessionId = :sessionId', { sessionId });

      if (etablissementId) {
        queryBuilder.andWhere('attendance.etablissementId = :etablissementId', {
          etablissementId,
        });
      }

      const count = await queryBuilder.getCount();

      this.logger.debug(
        `Found ${count} attendance records for session ${sessionId} in establishment ${etablissementId || 'all'}`,
      );
      return count > 0;
    } catch (error) {
      this.logger.error(
        `Error checking attendance records for session ${sessionId}: ${error.message}`,
      );
      // Return false if there's an error to avoid blocking status updates
      return false;
    }
  }

  /**
   * Parse a time slot string (e.g., "08:00 => 08:45") into start and end times
   * @param timeSlot The time slot string in format "HH:MM => HH:MM"
   * @param date The date to set the hours and minutes on
   * @returns Object containing startTime and endTime as Date objects
   */
  parseTimeSlot(
    timeSlot: string,
    date: Date,
  ): { startTime: Date; endTime: Date } {
    try {
      // Get the server's current timezone offset in hours.
      // `getTimezoneOffset()` returns the difference in minutes between UTC and local time.
      // Positive values mean local time is behind UTC (e.g., UTC-1 returns 60).
      // So, to convert a local hour to a UTC hour, you add this offset.
      const localTimezoneOffsetHours = date.getTimezoneOffset() / 60;

      // Create a new Date object for the session date, interpreted as UTC midnight.
      const sessionDateUTC = new Date(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
      );

      const [startStr, endStr] = timeSlot.split(' => ');

      if (!startStr || !endStr) {
        throw new Error(`Invalid timeSlot format: "${timeSlot}"`);
      }

      const startTime = new Date(sessionDateUTC);
      const endTime = new Date(sessionDateUTC);

      // Handle different time formats and convert local hours to UTC hours
      if (startStr.includes(':')) {
        // Format: "HH:MM => HH:MM"
        const [startHourLocal, startMinuteLocal] = startStr
          .split(':')
          .map(Number);
        const [endHourLocal, endMinuteLocal] = endStr.split(':').map(Number);

        const startHourUTC = startHourLocal + localTimezoneOffsetHours;
        const endHourUTC = endHourLocal + localTimezoneOffsetHours;

        startTime.setUTCHours(startHourUTC, startMinuteLocal, 0, 0);
        endTime.setUTCHours(endHourUTC, endMinuteLocal, 0, 0);
      } else {
        // Format: "H => H" or "HH => HH" (hour only)
        const startHourLocal = parseInt(startStr.trim(), 10);
        const endHourLocal = parseInt(endStr.trim(), 10);

        if (isNaN(startHourLocal) || isNaN(endHourLocal)) {
          throw new Error(
            `Invalid hour values: start="${startStr}", end="${endStr}"`,
          );
        }

        const startHourUTC = startHourLocal + localTimezoneOffsetHours;
        const endHourUTC = endHourLocal + localTimezoneOffsetHours;

        startTime.setUTCHours(startHourUTC, 0, 0, 0);
        endTime.setUTCHours(endHourUTC, 0, 0, 0);
      }

      return { startTime, endTime };
    } catch (error) {
      this.logger.error(
        `Error parsing timeSlot "${timeSlot}": ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Update statuses for all sessions on a specific date
   * @param date The date to update sessions for
   * @param etablissementId The establishment ID to filter by
   * @returns The number of sessions updated
   */
  async updateSessionStatusesForDate(
    date: Date,
    etablissementId?: string,
  ): Promise<number> {
    try {
      // Find all sessions for the specified date and establishment
      const queryBuilder = this.sessionRepository
        .createQueryBuilder('session')
        .where('session.date = :date', { date });

      if (etablissementId) {
        queryBuilder.andWhere('session.etablissementId = :etablissementId', {
          etablissementId,
        });
      }

      const sessions = await queryBuilder.getMany();

      let updatedCount = 0;

      // Update each session's status
      for (const session of sessions) {
        const newStatus = await this.determineSessionStatus(
          session,
          etablissementId,
        );

        // Only update if the status has changed
        if (newStatus !== session.status) {
          session.status = newStatus;
          session.updatedAt = new Date();
          await this.sessionRepository.save(session);
          updatedCount++;
        }
      }

      return updatedCount;
    } catch (error) {
      this.logger.error(
        `Error updating session statuses for date ${date}: ${error.message}`,
      );
      throw error;
    }
  }
}
