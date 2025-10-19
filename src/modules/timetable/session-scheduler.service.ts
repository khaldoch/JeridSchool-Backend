import {
  Injectable,
  Logger,
  Inject,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Connection } from 'typeorm';
import { Session, SessionStatus } from './entities/session.entity';
import { SessionStatusService } from './session-status.service';
import { SessionSchedulerConfig } from './session-scheduler.config';
import { Cache } from 'cache-manager';
import { Cron, SchedulerRegistry } from '@nestjs/schedule';

/**
 * Service responsible for scheduling and executing session status updates
 * Implements optimized query strategies to handle large numbers of sessions efficiently
 */
@Injectable()
export class SessionSchedulerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SessionSchedulerService.name);
  private isRunning = false;

  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
    private readonly connection: Connection,
    private readonly sessionStatusService: SessionStatusService,
    private readonly schedulerConfig: SessionSchedulerConfig,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private schedulerRegistry: SchedulerRegistry,
  ) {}

  /**
   * Initialize the scheduler when the module is loaded
   */
  async onModuleInit() {
    this.logger.log('Session scheduler initialized');

    // Run an initial update to ensure sessions are in the correct state
    try {
      const result = await this.processBatchedSessionUpdates();
      this.logger.log(
        `Initial session update: Processed ${result.processed} sessions, updated ${result.updated}`,
      );
    } catch (error) {
      this.logger.error(
        `Error during initial session update: ${error.message}`,
      );
    }
  }

  /**
   * Clean up resources when the module is destroyed
   */
  onModuleDestroy() {
    this.logger.log('Session scheduler shutting down');
  }

  /**
   * Scheduled task that runs at regular intervals to update session statuses
   * Uses a dynamic interval based on configuration
   */
  @Cron('0 */1 * * * *') // Run every 1 minute for real-time updates
  async updateSessionStatuses() {
    // Skip if another update is already running
    if (this.isRunning) {
      this.logger.log('Session status update already in progress, skipping');
      return;
    }

    this.isRunning = true;
    const startTime = process.hrtime();

    try {
      this.logger.log('Starting scheduled session status update');

      // Process sessions in batches
      const result = await this.processBatchedSessionUpdates();

      // Log the results
      const [seconds, nanoseconds] = process.hrtime(startTime);
      const duration = seconds * 1000 + nanoseconds / 1000000;

      this.logger.log(
        `Completed session status update. Processed ${result.processed} sessions, ` +
          `updated ${result.updated} in ${duration.toFixed(2)}ms`,
      );
    } catch (error) {
      this.logger.error(`Error updating session statuses: ${error.message}`);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Scheduled task that runs at midnight to process sessions for the next day
   * This ensures that sessions for the next day are properly initialized
   */
  @Cron('0 0 0 * * *') // Run at midnight every day
  async prepareNextDaySessions() {
    if (this.isRunning) {
      this.logger.log(
        'Session status update already in progress, skipping next day preparation',
      );
      return;
    }

    this.isRunning = true;

    try {
      this.logger.log('Preparing sessions for the next day');

      // Get tomorrow's date
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      // Process sessions for tomorrow
      const result = await this.processSessionsForDate(tomorrow);

      this.logger.log(
        `Completed next day session preparation. Processed ${result.processed} sessions, ` +
          `updated ${result.updated}`,
      );
    } catch (error) {
      this.logger.error(`Error preparing next day sessions: ${error.message}`);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Get sessions that need status updates, using optimized query strategy
   * @param page Page number for pagination (0-based)
   * @returns Array of sessions that need status updates
   */
  async getSessionsForStatusUpdate(page = 0): Promise<Session[]> {
    try {
      const { batchSize } = this.schedulerConfig;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Performance metrics
      const startTime = process.hrtime();

      // Query sessions that need updates using an optimized strategy
      // 1. Only query sessions for today to reduce the result set
      // 2. Use indexed fields for filtering
      // 3. Use pagination to limit the result set size
      // 4. Only query sessions that might need status updates
      // 5. Order by ID instead of createdAt to avoid the missing column issue
      const sessions = await this.sessionRepository
        .createQueryBuilder('session')
        .where('session.date = :today AND session.status IS NULL', { today })
        .orWhere('session.date = :today AND session.status = :pending', {
          today,
          pending: SessionStatus.PENDING,
        })
        .orWhere('session.date = :today AND session.status = :ongoing', {
          today,
          ongoing: SessionStatus.ONGOING,
        })
        .orWhere('session.date < :today AND session.status = :ongoing', {
          today,
          ongoing: SessionStatus.ONGOING,
        })
        .orWhere('session.date < :today AND session.status = :pending', {
          today,
          pending: SessionStatus.PENDING,
        })
        .orWhere('session.date < :today AND session.status IS NULL', { today })
        .orderBy('session.id', 'ASC')
        .take(batchSize)
        .skip(page * batchSize)
        .getMany();

      // Log performance metrics if enabled
      if (this.schedulerConfig.logPerformanceMetrics) {
        const [seconds, nanoseconds] = process.hrtime(startTime);
        const duration = seconds * 1000 + nanoseconds / 1000000;
        this.logger.log(
          `Query performance: Retrieved ${sessions.length} sessions in ${duration.toFixed(2)}ms`,
        );
      }

      // Log session count for monitoring
      if (sessions.length > 0) {
        this.logger.log(
          `SessionScheduler: Found ${sessions.length} sessions for status update on ${today.toISOString().split('T')[0]}`,
        );
      }

      return sessions;
    } catch (error) {
      this.logger.error(
        `Error getting sessions for status update: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Get sessions for a specific date that need status updates
   * @param date The date to get sessions for
   * @param page Page number for pagination (0-based)
   * @returns Array of sessions that need status updates
   */
  async getSessionsForDate(date: Date, page = 0): Promise<Session[]> {
    try {
      const { batchSize } = this.schedulerConfig;

      // Set the time to the beginning of the day
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);

      // Set the time to the end of the day
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);

      // Performance metrics
      const startTime = process.hrtime();

      // Query sessions for the specified date using query builder
      const sessions = await this.sessionRepository
        .createQueryBuilder('session')
        .where('session.date BETWEEN :startDate AND :endDate', {
          startDate,
          endDate,
        })
        .andWhere(
          '(session.status IS NULL OR session.status NOT IN (:...finalStatuses))',
          {
            finalStatuses: [SessionStatus.REPORTED, SessionStatus.CANCELED],
          },
        )
        .orderBy('session.date', 'ASC')
        .take(batchSize)
        .skip(page * batchSize)
        .getMany();

      // Log performance metrics if enabled
      if (this.schedulerConfig.logPerformanceMetrics) {
        const [seconds, nanoseconds] = process.hrtime(startTime);
        const duration = seconds * 1000 + nanoseconds / 1000000;
        this.logger.log(
          `Query performance: Retrieved ${sessions.length} sessions for date ${date.toISOString().split('T')[0]} in ${duration.toFixed(2)}ms`,
        );
      }

      return sessions;
    } catch (error) {
      this.logger.error(`Error getting sessions for date: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get sessions that are likely to change status soon (within next 2 hours)
   * This helps prioritize real-time updates for sessions that are about to start or end
   */
  async getSessionsNearStatusChange(): Promise<Session[]> {
    try {
      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Get all sessions for today that might change status
      const sessions = await this.sessionRepository
        .createQueryBuilder('session')
        .where('session.date = :today', { today })
        .andWhere('session.status IN (:...statuses)', {
          statuses: [SessionStatus.PENDING, SessionStatus.ONGOING],
        })
        .orderBy('session.timeSlot', 'ASC')
        .getMany();

      // Filter sessions that are within 2 hours of a status change
      const nearChangesSessions = [];
      for (const session of sessions) {
        try {
          const { startTime, endTime } =
            this.sessionStatusService.parseTimeSlot(
              session.timeSlot,
              session.date,
            );

          const timeDiffToStart = startTime.getTime() - now.getTime();
          const timeDiffToEnd = endTime.getTime() - now.getTime();

          // Include sessions that start or end within 2 hours
          const twoHours = 2 * 60 * 60 * 1000; // 2 hours in milliseconds

          if (
            (timeDiffToStart > 0 && timeDiffToStart <= twoHours) || // Starting soon
            (timeDiffToEnd > 0 && timeDiffToEnd <= twoHours) || // Ending soon
            (timeDiffToStart <= 0 && timeDiffToEnd > 0)
          ) {
            // Currently ongoing
            nearChangesSessions.push(session);
          }
        } catch (error) {
          this.logger.warn(
            `Error parsing time slot for session ${session.id}: ${error.message}`,
          );
        }
      }

      this.logger.debug(
        `Found ${nearChangesSessions.length} sessions near status change`,
      );
      return nearChangesSessions;
    } catch (error) {
      this.logger.error(
        `Error getting sessions near status change: ${error.message}`,
      );
      return [];
    }
  }

  /**
   * Get sessions that are currently ongoing based on the current time
   * @param page Page number for pagination (0-based)
   * @returns Array of sessions that are currently ongoing
   */
  async getCurrentlyOngoingSessions(page = 0): Promise<Session[]> {
    try {
      const { batchSize } = this.schedulerConfig;
      const now = new Date();

      // Set the time to the beginning of the day
      const today = new Date(now);
      today.setHours(0, 0, 0, 0);

      // Performance metrics
      const startTime = process.hrtime();

      // Get all sessions for today using query builder
      const sessions = await this.sessionRepository
        .createQueryBuilder('session')
        .select('session')
        .where('session.date = :today', { today })
        .orderBy('session.id', 'ASC')
        .take(batchSize)
        .skip(page * batchSize)
        .getMany();

      // Filter sessions that are currently ongoing based on their time slots
      const ongoingSessions = [];
      for (const session of sessions) {
        const { startTime: sessionStartTime, endTime: sessionEndTime } =
          this.sessionStatusService.parseTimeSlot(
            session.timeSlot,
            session.date,
          );

        if (now >= sessionStartTime && now <= sessionEndTime) {
          ongoingSessions.push(session);
        }
      }

      // Log performance metrics if enabled
      if (this.schedulerConfig.logPerformanceMetrics) {
        const [seconds, nanoseconds] = process.hrtime(startTime);
        const duration = seconds * 1000 + nanoseconds / 1000000;
        this.logger.log(
          `Query performance: Found ${ongoingSessions.length} ongoing sessions in ${duration.toFixed(2)}ms`,
        );
      }

      return ongoingSessions;
    } catch (error) {
      this.logger.error(
        `Error getting currently ongoing sessions: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Process sessions in batches to update their statuses
   * Uses transaction batching for better performance and data consistency
   * @returns The number of sessions processed and updated
   */
  async processBatchedSessionUpdates(): Promise<{
    processed: number;
    updated: number;
  }> {
    try {
      const { maxConcurrentBatches, maxRetries, retryDelayMs } =
        this.schedulerConfig;

      let page = 0;
      let hasMore = true;
      let totalProcessed = 0;
      let totalUpdated = 0;

      // Performance metrics
      const startTime = process.hrtime();

      // Process batches until we've processed all sessions or reached the max concurrent batches
      while (hasMore && page < maxConcurrentBatches) {
        // Get a batch of sessions to process
        const sessions = await this.getSessionsForStatusUpdate(page);

        if (sessions.length === 0) {
          hasMore = false;
          break;
        }

        // Process this batch in a transaction for data consistency
        const batchResult = await this.processBatchWithRetry(
          sessions,
          maxRetries,
          retryDelayMs,
        );

        totalProcessed += sessions.length;
        totalUpdated += batchResult.updated;

        page++;
      }

      // Log performance metrics if enabled
      if (this.schedulerConfig.logPerformanceMetrics) {
        const [seconds, nanoseconds] = process.hrtime(startTime);
        const duration = seconds * 1000 + nanoseconds / 1000000;
        this.logger.log(
          `Batch processing performance: Processed ${totalProcessed} sessions, updated ${totalUpdated} in ${duration.toFixed(2)}ms`,
        );
      }

      return { processed: totalProcessed, updated: totalUpdated };
    } catch (error) {
      this.logger.error(
        `Error processing batched session updates: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Process a batch of sessions with retry logic
   * @param sessions The sessions to process
   * @param maxRetries Maximum number of retries
   * @param retryDelayMs Delay between retries in milliseconds
   * @returns The result of the batch processing
   */
  private async processBatchWithRetry(
    sessions: Session[],
    maxRetries: number,
    retryDelayMs: number,
  ): Promise<{ updated: number }> {
    let retries = 0;

    while (retries <= maxRetries) {
      try {
        return await this.processBatchInTransaction(sessions);
      } catch (error) {
        retries++;
        this.logger.warn(
          `Batch processing failed, retry ${retries}/${maxRetries}: ${error.message}`,
        );

        if (retries > maxRetries) {
          throw error;
        }

        // Wait before retrying
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
    }

    // This should never be reached due to the throw in the catch block
    return { updated: 0 };
  }

  /**
   * Process a batch of sessions in a transaction
   * @param sessions The sessions to process
   * @returns The result of the batch processing
   */
  private async processBatchInTransaction(
    sessions: Session[],
  ): Promise<{ updated: number }> {
    // Use a transaction for data consistency
    return this.connection.transaction(async (manager) => {
      let updated = 0;
      const statusUpdates = [];

      for (const session of sessions) {
        // Try to get the status from cache first
        const oldStatus = session.status;
        const newStatus = await this.getCachedSessionStatus(session);

        // Only update if the status has changed
        if (newStatus !== oldStatus) {
          session.status = newStatus;
          // Don't set updatedAt since the column might not exist
          await manager.save(Session, session);
          updated++;

          // Collect status updates for broadcasting
          statusUpdates.push({
            sessionId: session.id,
            oldStatus,
            newStatus,
            timestamp: new Date().toISOString(),
            sessionData: {
              id: session.id,
              className: session.className,
              subjectName: session.subjectName,
              date: session.date,
              timeSlot: session.timeSlot,
              status: newStatus,
              teacherId: session.teacherId,
            },
          });
        }
      }

      // Broadcast batch status updates if any sessions were updated
      if (statusUpdates.length > 0) {
        try {
          // Use the session status service to broadcast updates
          await this.sessionStatusService.broadcastBatchStatusUpdates(
            statusUpdates,
          );
        } catch (error) {
          this.logger.warn(
            `Error broadcasting batch status updates: ${error.message}`,
          );
        }
      }

      return { updated };
    });
  }

  /**
   * Get the session status from cache if available, otherwise determine it and cache it
   * @param session The session to get the status for
   * @returns The session status (never null)
   */
  private async getCachedSessionStatus(
    session: Session,
  ): Promise<SessionStatus> {
    // Only use caching if enabled in config
    if (!this.schedulerConfig.enableCaching) {
      return this.sessionStatusService.determineSessionStatus(session);
    }

    // Create a unique cache key for this session
    const cacheKey = `session_status_${session.id}_${new Date().toISOString().split('T')[0]}`;

    try {
      // Try to get the status from cache
      const cachedStatus = await this.cacheManager.get<SessionStatus>(cacheKey);

      // If found in cache, return it
      if (cachedStatus !== undefined && cachedStatus !== null) {
        return cachedStatus;
      }

      // Otherwise, determine the status and cache it
      const newStatus =
        await this.sessionStatusService.determineSessionStatus(session);

      // Ensure we never cache null values
      if (newStatus === null || newStatus === undefined) {
        this.logger.error(
          `SessionScheduler: determineSessionStatus returned null for session ${session.id}, using PENDING as fallback`,
        );
        const fallbackStatus = SessionStatus.PENDING;
        await this.cacheManager.set(
          cacheKey,
          fallbackStatus,
          this.schedulerConfig.cacheTTLMinutes * 60,
        );
        return fallbackStatus;
      }

      // Cache the result with TTL from config (converted to seconds)
      await this.cacheManager.set(
        cacheKey,
        newStatus,
        this.schedulerConfig.cacheTTLMinutes * 60,
      );

      return newStatus;
    } catch (error) {
      // If caching fails, fall back to direct determination
      this.logger.warn(
        `Cache error for session ${session.id}: ${error.message}`,
      );
      const status =
        await this.sessionStatusService.determineSessionStatus(session);

      // Ensure we never return null even in error cases
      if (status === null || status === undefined) {
        this.logger.error(
          `SessionScheduler: determineSessionStatus returned null in error case for session ${session.id}, using PENDING as fallback`,
        );
        return SessionStatus.PENDING;
      }

      return status;
    }
  }

  /**
   * Invalidate the cache for a specific session
   * @param sessionId The ID of the session to invalidate the cache for
   */
  async invalidateSessionCache(sessionId: string): Promise<void> {
    if (!this.schedulerConfig.enableCaching) {
      return;
    }

    try {
      // Delete the specific cache entry for this session
      // Note: In newer versions of cache-manager, we can't easily get all keys
      // So we'll just delete the specific key for today's date
      const today = new Date().toISOString().split('T')[0];
      const cacheKey = `session_status_${sessionId}_${today}`;
      await this.cacheManager.del(cacheKey);

      this.logger.debug(`Invalidated cache for session ${sessionId}`);
    } catch (error) {
      this.logger.warn(
        `Error invalidating cache for session ${sessionId}: ${error.message}`,
      );
      // Continue without failing - cache invalidation is not critical
    }
  }

  /**
   * Process sessions for a specific date in batches
   * @param date The date to process sessions for
   * @returns The number of sessions processed and updated
   */
  async processSessionsForDate(
    date: Date,
  ): Promise<{ processed: number; updated: number }> {
    try {
      const { maxConcurrentBatches } = this.schedulerConfig;

      let page = 0;
      let hasMore = true;
      let totalProcessed = 0;
      let totalUpdated = 0;

      // Performance metrics
      const startTime = process.hrtime();

      // Process batches until we've processed all sessions or reached the max concurrent batches
      while (hasMore && page < maxConcurrentBatches) {
        // Get a batch of sessions to process
        const sessions = await this.getSessionsForDate(date, page);

        if (sessions.length === 0) {
          hasMore = false;
          break;
        }

        // Process this batch in a transaction
        const batchResult = await this.processBatchInTransaction(sessions);

        totalProcessed += sessions.length;
        totalUpdated += batchResult.updated;

        page++;
      }

      // Log performance metrics if enabled
      if (this.schedulerConfig.logPerformanceMetrics) {
        const [seconds, nanoseconds] = process.hrtime(startTime);
        const duration = seconds * 1000 + nanoseconds / 1000000;
        this.logger.log(
          `Date processing performance: Processed ${totalProcessed} sessions for date ${date.toISOString().split('T')[0]}, updated ${totalUpdated} in ${duration.toFixed(2)}ms`,
        );
      }

      return { processed: totalProcessed, updated: totalUpdated };
    } catch (error) {
      this.logger.error(`Error processing sessions for date: ${error.message}`);
      throw error;
    }
  }
}
