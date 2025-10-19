import {
  Injectable,
  Logger,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './entities/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { Student } from '../user-managment/student/entities/student.entity';
import {
  Attendance,
  AttendanceStatus,
} from '../attendance/entities/attendance.entity';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    @InjectRepository(Student)
    private studentRepository: Repository<Student>,
  ) {}

  async create(
    createNotificationDto: CreateNotificationDto,
  ): Promise<Notification> {
    try {
      const notification = this.notificationRepository.create(
        createNotificationDto,
      );
      return this.notificationRepository.save(notification);
    } catch (error) {
      this.logger.error(`Error creating notification: ${error.message}`);
      throw new InternalServerErrorException('Failed to create notification');
    }
  }

  async findAll(): Promise<Notification[]> {
    return this.notificationRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findByUser(userId: string): Promise<Notification[]> {
    return this.notificationRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async findUnreadByUser(userId: string): Promise<Notification[]> {
    return this.notificationRepository.find({
      where: { userId, isRead: false },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Notification> {
    const notification = await this.notificationRepository.findOne({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    return notification;
  }

  async markAsRead(id: string): Promise<Notification> {
    const notification = await this.findOne(id);
    notification.isRead = true;
    return this.notificationRepository.save(notification);
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepository.update(
      { userId, isRead: false },
      { isRead: true },
    );
  }

  async remove(id: string): Promise<void> {
    const result = await this.notificationRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }
  }

  /**
   * Create a notification for a parent about their child's attendance
   *
   * @param attendance The attendance record
   * @returns The created notification
   */
  async createAttendanceNotification(
    attendance: Attendance,
  ): Promise<Notification | null> {
    try {
      // Only notify for absences or left early
      if (
        attendance.status !== AttendanceStatus.ABSENT &&
        attendance.status !== AttendanceStatus.LEFT_EARLY
      ) {
        return null;
      }

      // Find the student
      const student = await this.studentRepository.findOne({
        where: { id: attendance.studentId },
        relations: ['parent'],
      });

      if (!student || !student.parent) {
        this.logger.warn(`No parent found for student ${attendance.studentId}`);
        return null;
      }

      // Create notification for the parent
      const statusText =
        attendance.status === AttendanceStatus.ABSENT ? 'absent' : 'left early';
      // Temporarily removed reason field until database migration is complete
      const reasonText = '';

      const notification = await this.create({
        userId: student.parent.id,
        title: `Attendance Alert: ${student.firstname} ${student.lastname}`,
        content: `Your child ${student.firstname} ${student.lastname} was marked as ${statusText} for a class on ${attendance.date.toLocaleDateString()}.${reasonText}`,
        type: NotificationType.ATTENDANCE,
        relatedEntityId: attendance.id,
        createdBy: attendance.createdBy,
      });

      return notification;
    } catch (error) {
      this.logger.error(
        `Error creating attendance notification: ${error.message}`,
      );
      return null;
    }
  }
}
