import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ActivityLog,
  ActivityType,
  ActionType,
} from './entities/activity-log.entity';

@Injectable()
export class ActivityLoggerService {
  private readonly logger = new Logger(ActivityLoggerService.name);

  constructor(
    @InjectRepository(ActivityLog)
    private activityLogRepository: Repository<ActivityLog>,
  ) {}

  /**
   * Log an activity
   * @param type Type of entity (student, teacher, parent, etc.)
   * @param action Action performed (create, update, delete)
   * @param entityId ID of the entity
   * @param entityName Name of the entity (usually firstname + lastname)
   * @param details Additional details about the action
   * @param performedById ID of the user who performed the action
   * @param performedByName Name of the user who performed the action
   * @param performedByRole Role of the user who performed the action
   * @param etablissementId ID of the establishment
   * @returns The created activity log
   */
  async logActivity(
    type: ActivityType,
    action: ActionType,
    entityId: string,
    entityName: string,
    details: string,
    performedById: string,
    performedByName: string,
    performedByRole: string,
    etablissementId: string,
  ): Promise<ActivityLog> {
    try {
      this.logger.log(
        `Logging activity: ${action} ${type} ${entityName} by ${performedByName}`,
      );

      const activity = this.activityLogRepository.create({
        type,
        action,
        entityId,
        entityName,
        details,
        performedById,
        performedByName,
        performedByRole,
        etablissementId,
        timestamp: new Date(),
      });

      return await this.activityLogRepository.save(activity);
    } catch (error) {
      this.logger.error(
        `Error logging activity: ${error.message}`,
        error.stack,
      );
      // Return null instead of throwing to prevent disrupting the main operation
      return null;
    }
  }

  /**
   * Log a creation activity
   */
  async logCreation(
    type: ActivityType,
    entityId: string,
    entityName: string,
    performedById: string,
    performedByName: string,
    performedByRole: string,
    etablissementId: string,
  ): Promise<ActivityLog> {
    return this.logActivity(
      type,
      ActionType.CREATE,
      entityId,
      entityName,
      `New ${type} created: ${entityName}`,
      performedById,
      performedByName,
      performedByRole,
      etablissementId,
    );
  }

  /**
   * Log an update activity
   */
  async logUpdate(
    type: ActivityType,
    entityId: string,
    entityName: string,
    performedById: string,
    performedByName: string,
    performedByRole: string,
    etablissementId: string,
  ): Promise<ActivityLog> {
    return this.logActivity(
      type,
      ActionType.UPDATE,
      entityId,
      entityName,
      `${type} updated: ${entityName}`,
      performedById,
      performedByName,
      performedByRole,
      etablissementId,
    );
  }

  /**
   * Log a deletion activity
   */
  async logDeletion(
    type: ActivityType,
    entityId: string,
    entityName: string,
    performedById: string,
    performedByName: string,
    performedByRole: string,
    etablissementId: string,
  ): Promise<ActivityLog> {
    return this.logActivity(
      type,
      ActionType.DELETE,
      entityId,
      entityName,
      `${type} deleted: ${entityName}`,
      performedById,
      performedByName,
      performedByRole,
      etablissementId,
    );
  }
}
