import {
  Injectable,
  Logger,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { DashboardCacheService } from './dashboard.cache.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ActivityLog,
  ActivityType,
  ActionType,
} from './entities/activity-log.entity';
import { DashboardStatsDto } from './dto/dashboard-stats.dto';
import { ActivityLogDto } from './dto/activity-log.dto';
import { SystemHealthDto } from './dto/system-health.dto';
import { Role } from '../../auth/enums/role.enum';
import { StudentService } from '../user-managment/student/student.service';
import { TeacherService } from '../user-managment/teacher/teacher.service';
import { AdminService } from '../user-managment/admin/admin.service';
import { ParentService } from '../user-managment/parent/parent.service';
import { ClassService } from '../academic/class/class.service';
import { SubjectService } from '../academic/subject/subject.service';
import { GradeService } from '../academic/grade/grade.service';
import { ClassroomService } from '../academic/classroom/classroom.service';
import { AttendanceService } from '../attendance/attendance.service';
import { EtablissementService } from '../etablissement/etablissement.service';
// UserEntity import removed as it's no longer needed

@Injectable()
export class DashboardService {
  private readonly logger: Logger;

  // Reference to the dashboard gateway (will be set after initialization)
  private dashboardGateway: any;

  constructor(
    @InjectRepository(ActivityLog)
    private activityLogRepository: Repository<ActivityLog>,
    @Inject(forwardRef(() => StudentService))
    private studentService: StudentService,
    @Inject(TeacherService)
    private teacherService: TeacherService,
    @Inject(AdminService)
    private adminService: AdminService,
    @Inject(ParentService)
    private parentService: ParentService,
    @Inject(ClassService)
    private classService: ClassService,
    @Inject(SubjectService)
    private subjectService: SubjectService,
    @Inject(GradeService)
    private gradeService: GradeService,
    @Inject(ClassroomService)
    private classroomService: ClassroomService,
    @Inject(AttendanceService)
    private attendanceService: AttendanceService,
    @Inject(EtablissementService)
    private etablissementService: EtablissementService,
    @Inject(DashboardCacheService)
    private cacheService: DashboardCacheService,
  ) {
    this.logger = new Logger(DashboardService.name);
  }

  /**
   * Set the dashboard gateway reference
   * This is called from the gateway after initialization
   */
  setDashboardGateway(gateway: any) {
    if (!gateway) {
      console.warn('Attempted to set undefined or null gateway reference');
      return;
    }

    this.dashboardGateway = gateway;
    console.log('Dashboard gateway reference set');
  }

  /**
   * Get dashboard statistics based on user role
   */
  async getStats(
    userId: string,
    userRole: Role,
    etablissementId?: string,
    useCache: boolean = true,
  ): Promise<DashboardStatsDto> {
    // Check if etablissementId is provided - return empty stats if not
    if (!etablissementId) {
      this.logger.log(
        `No etablissementId provided for user ${userId}. Returning empty stats.`,
      );
      return this.getEmptyStats();
    }

    // Determine cache key based on user role and establishment
    let cacheKey: string;

    if (userRole === Role.SUPER_ADMIN) {
      cacheKey = `system-wide-${etablissementId}`;
    } else if (etablissementId) {
      cacheKey = `school-${etablissementId}`;
    } else {
      cacheKey = `user-${userId}`;
    }

    // Try to get from cache first if useCache is true
    if (useCache) {
      const cachedStats = this.cacheService.getStats(cacheKey);
      if (cachedStats) {
        this.logger.debug(`Using cached stats for ${cacheKey}`);
        return cachedStats;
      }
    }
    this.logger.log(
      `Getting dashboard stats for user ${userId} with role ${userRole} and etablissement ${etablissementId}`,
    );

    this.logger.log(`Getting dashboard stats for ${cacheKey}`);

    // Get stats based on user role
    let stats: DashboardStatsDto;

    // For teachers, we need to get stats related to their classes and students
    if (userRole === Role.TEACHER) {
      stats = await this.getTeacherStats(userId);
    }
    // For both admins and super admins, we get stats for their school when etablissementId is provided
    else if (
      (userRole === Role.ADMIN || userRole === Role.SUPER_ADMIN) &&
      etablissementId
    ) {
      stats = await this.getSchoolStats(etablissementId);
    }
    // Default case - return empty stats
    else {
      stats = this.getEmptyStats();
    }

    // Cache the result if useCache is true
    if (useCache) {
      this.cacheService.setStats(cacheKey, stats);
    }

    return stats;
  }

  /**
   * Get statistics for a teacher
   */
  private async getTeacherStats(teacherId: string): Promise<DashboardStatsDto> {
    try {
      // Get the teacher to find their etablissementId
      const teacher = await this.teacherService.findOne(teacherId);
      if (!teacher) {
        throw new NotFoundException(`Teacher with ID ${teacherId} not found`);
      }

      const etablissementId = teacher.etablissementId;

      // If no etablissementId, return empty stats
      if (!etablissementId) {
        this.logger.log(
          `Teacher ${teacherId} has no etablissementId. Returning empty stats.`,
        );
        return this.getEmptyStats();
      }

      // Get all students in the teacher's classes
      // This is a simplified approach - in a real implementation, you would query
      // the students that are specifically in the teacher's classes
      const students = await this.studentService.findAll(etablissementId);
      const activeStudents = students.filter((s) => s.isActive);

      // Get recent students (added in the last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const recentStudents = students.filter(
        (s) => s.createdAt && new Date(s.createdAt) > thirtyDaysAgo,
      );

      // Get attendance rate (simplified)
      // In a real implementation, you would calculate this based on actual attendance records
      const attendanceRate = 92; // Placeholder value

      // Get classes for this establishment directly
      const classes = await this.classService.findAll(etablissementId);
      this.logger.log(
        `Found ${classes.length} classes for teacher ${teacherId} in establishment ${etablissementId}`,
      );

      // Get grades for this establishment
      const grades = await this.gradeService.findAll(etablissementId);

      return {
        students: {
          total: students.length,
          active: activeStudents.length,
          inactive: students.length - activeStudents.length,
          recentlyAdded: recentStudents.length,
        },
        teachers: {
          total: 1, // Just the current teacher
          active: 1,
          inactive: 0,
        },
        parents: {
          total: 0, // Simplified - not relevant for teacher view
          active: 0,
          inactive: 0,
        },
        classes: {
          total: classes.length, // Now properly calculated
        },
        subjects: {
          total: 0, // Would be calculated based on teacher's subjects
        },
        classrooms: {
          total: 0, // Not directly relevant for teacher view
        },
        grades: {
          total: grades.length, // Now properly calculated
        },
        admins: {
          total: 0, // Not relevant for teacher view
          active: 0,
          inactive: 0,
        },
        attendance: {
          rate: attendanceRate,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error getting teacher stats: ${error.message}`,
        error.stack,
      );
      return this.getEmptyStats();
    }
  }

  /**
   * Get statistics for a specific school
   */
  private async getSchoolStats(
    etablissementId: string,
  ): Promise<DashboardStatsDto> {
    try {
      // Get all entities for this establishment
      const students = await this.studentService.findAll(etablissementId);
      const activeStudents = students.filter((s) => s.isActive);

      const teachers = await this.teacherService.findAll(etablissementId);
      const activeTeachers = teachers.filter((t) => t.isActive);

      const admins = await this.adminService.findAll(etablissementId);
      const activeAdmins = admins.filter((a) => a.isActive);

      // For parents, we need to get all parents of students in this establishment
      // This is a simplified approach
      const parents = await this.parentService.findAll(etablissementId);
      const activeParents = parents.filter((p) => p.isActive);

      // Get classes for this establishment directly
      const classes = await this.classService.findAll(etablissementId);
      this.logger.log(
        `Found ${classes.length} classes for establishment ${etablissementId}`,
      );

      // Get grades for this establishment
      const grades = await this.gradeService.findAll(etablissementId, true);

      const subjects = await this.subjectService.findAll(etablissementId);
      const classrooms = await this.classroomService.findAll(etablissementId);

      // Get recent students (added in the last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const recentStudents = students.filter(
        (s) => s.createdAt && new Date(s.createdAt) > thirtyDaysAgo,
      );

      // Get attendance rate (simplified)
      // In a real implementation, you would calculate this based on actual attendance records
      const attendanceRate = 92; // Placeholder value

      return {
        students: {
          total: students.length,
          active: activeStudents.length,
          inactive: students.length - activeStudents.length,
          recentlyAdded: recentStudents.length,
        },
        teachers: {
          total: teachers.length,
          active: activeTeachers.length,
          inactive: teachers.length - activeTeachers.length,
        },
        parents: {
          total: parents.length,
          active: activeParents.length,
          inactive: parents.length - activeParents.length,
        },
        classes: {
          total: classes.length,
        },
        subjects: {
          total: subjects.length,
        },
        classrooms: {
          total: classrooms.length,
        },
        grades: {
          total: grades.length,
        },
        admins: {
          total: admins.length,
          active: activeAdmins.length,
          inactive: admins.length - activeAdmins.length,
        },
        attendance: {
          rate: attendanceRate,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error getting school stats: ${error.message}`,
        error.stack,
      );
      return this.getEmptyStats();
    }
  }

  /**
   * Get system-wide statistics
   */
  private async getSystemWideStats(): Promise<DashboardStatsDto> {
    try {
      // Get all entities across all establishments
      const students = await this.studentService.findAll();
      const activeStudents = students.filter((s) => s.isActive);

      const teachers = await this.teacherService.findAll();
      const activeTeachers = teachers.filter((t) => t.isActive);

      const admins = await this.adminService.findAll();
      const activeAdmins = admins.filter((a) => a.isActive);

      const parents = await this.parentService.findAll();
      const activeParents = parents.filter((p) => p.isActive);

      // Get all classes directly
      const classes = await this.classService.findAll();
      this.logger.log(`Found ${classes.length} classes system-wide`);

      // Get all grades
      const grades = await this.gradeService.findAll();

      const subjects = await this.subjectService.findAll();
      const classrooms = await this.classroomService.findAll();

      // Get recent students (added in the last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const recentStudents = students.filter(
        (s) => s.createdAt && new Date(s.createdAt) > thirtyDaysAgo,
      );

      // Get attendance rate (simplified)
      // In a real implementation, you would calculate this based on actual attendance records
      const attendanceRate = 92; // Placeholder value

      return {
        students: {
          total: students.length,
          active: activeStudents.length,
          inactive: students.length - activeStudents.length,
          recentlyAdded: recentStudents.length,
        },
        teachers: {
          total: teachers.length,
          active: activeTeachers.length,
          inactive: teachers.length - activeTeachers.length,
        },
        parents: {
          total: parents.length,
          active: activeParents.length,
          inactive: parents.length - activeParents.length,
        },
        classes: {
          total: classes.length,
        },
        subjects: {
          total: subjects.length,
        },
        classrooms: {
          total: classrooms.length,
        },
        grades: {
          total: grades.length,
        },
        admins: {
          total: admins.length,
          active: activeAdmins.length,
          inactive: admins.length - activeAdmins.length,
        },
        attendance: {
          rate: attendanceRate,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error getting system-wide stats: ${error.message}`,
        error.stack,
      );
      return this.getEmptyStats();
    }
  }

  /**
   * Get empty statistics (fallback)
   */
  private getEmptyStats(): DashboardStatsDto {
    return {
      students: { total: 0, active: 0, inactive: 0, recentlyAdded: 0 },
      teachers: { total: 0, active: 0, inactive: 0 },
      parents: { total: 0, active: 0, inactive: 0 },
      classes: { total: 0 },
      subjects: { total: 0 },
      classrooms: { total: 0 },
      grades: { total: 0 },
      admins: { total: 0, active: 0, inactive: 0 },
      attendance: { rate: 0 },
    };
  }

  /**
   * Log an activity
   */
  async logActivity(
    type: ActivityType,
    action: ActionType,
    entityId: string,
    entityName: string,
    details: string,
    performedById: string,
    performedByName: string,
    performedByRole?: string,
    etablissementId?: string,
  ): Promise<ActivityLog> {
    try {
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

      const savedActivity = await this.activityLogRepository.save(activity);

      // Invalidate relevant caches when activities are logged
      if (etablissementId) {
        this.cacheService.invalidateStats(`school-${etablissementId}`);
      } else {
        // If no establishment ID, invalidate all stats caches to be safe
        this.cacheService.invalidateAll();
      }

      // Broadcast the activity update via WebSocket if gateway is available
      if (this.dashboardGateway) {
        try {
          // Convert to DTO format for broadcasting
          const activityDto = {
            id: savedActivity.id,
            type: savedActivity.type,
            action: savedActivity.action,
            entityId: savedActivity.entityId,
            entityName: savedActivity.entityName,
            timestamp: savedActivity.timestamp,
            details: savedActivity.details,
            performedBy: {
              id: savedActivity.performedById,
              name: savedActivity.performedByName,
              role: savedActivity.performedByRole,
            },
          };

          this.dashboardGateway.broadcastActivityUpdate(
            activityDto,
            savedActivity.etablissementId,
          );
        } catch (wsError) {
          // Don't let WebSocket errors affect the main operation
          this.logger.error(`Error broadcasting activity: ${wsError.message}`);
        }
      }

      return savedActivity;
    } catch (error) {
      this.logger.error(
        `Error logging activity: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Get recent activities based on user role
   */
  async getActivities(
    userId: string,
    userRole: Role,
    limit: number = 10,
    etablissementId?: string,
  ): Promise<ActivityLogDto[]> {
    try {
      // Check if etablissementId is provided - return empty activities if not
      if (!etablissementId) {
        this.logger.log(
          `No etablissementId provided for user ${userId}. Returning empty activities.`,
        );
        return [];
      }

      this.logger.log(
        `Getting activities for user ${userId} with role ${userRole} and etablissementId ${etablissementId}`,
      );

      const whereClause: any = {};

      // Always filter by establishment ID
      whereClause.etablissementId = etablissementId;

      // Additional filters based on user role
      if (userRole === Role.TEACHER) {
        // For teachers, get activities related to their classes and students
        const teacher = await this.teacherService.findOne(userId);
        if (!teacher) {
          this.logger.warn(`Teacher with ID ${userId} not found`);
          return [];
        }
      }
      // For both admins and super admins, we already have the etablissementId filter
      // No additional filtering needed

      // Check if there are any activities for this establishment
      const count = await this.activityLogRepository.count({
        where: whereClause,
      });

      this.logger.log(
        `Found ${count} activities for establishment ${etablissementId}`,
      );

      const activities = await this.activityLogRepository.find({
        where: whereClause,
        order: { timestamp: 'DESC' },
        take: limit,
      });

      this.logger.log(`Returning ${activities.length} activities`);

      // Map to DTO format
      return activities.map((activity) => ({
        id: activity.id,
        type: activity.type,
        action: activity.action,
        entityId: activity.entityId,
        entityName: activity.entityName,
        timestamp: activity.timestamp,
        details: activity.details,
        performedBy: {
          id: activity.performedById,
          name: activity.performedByName,
          role: activity.performedByRole,
        },
      }));
    } catch (error) {
      this.logger.error(
        `Error getting activities: ${error.message}`,
        error.stack,
      );
      return [];
    }
  }

  // Sample activity generation has been removed to only show real activity data

  /**
   * Get system health metrics
   */
  async getSystemHealth(
    _userId: string, // Prefix with underscore to indicate it's not used
    userRole: Role,
    etablissementId?: string,
    useCache: boolean = true,
  ): Promise<SystemHealthDto> {
    try {
      this.logger.log(
        `Getting system health for user role ${userRole} and etablissement ${etablissementId || 'none'}`,
      );

      // Only super admins and admins can access system health
      if (userRole !== Role.SUPER_ADMIN && userRole !== Role.ADMIN) {
        throw new NotFoundException(
          'System health metrics not available for this user role',
        );
      }

      // Check if etablissementId is provided - return default health data if not
      if (!etablissementId) {
        this.logger.log(
          `No etablissementId provided. Returning default health data.`,
        );

        // For SuperAdmin without an etablissementId, return system-wide default data
        if (userRole === Role.SUPER_ADMIN) {
          return {
            storage: { used: 45, total: 100, unit: 'GB' },
            records: {
              total: 250,
              students: 150,
              teachers: 50,
              parents: 40,
              other: 10,
            },
            backups: { last: new Date(), next: new Date(), status: 'healthy' },
            performance: { responseTime: 120, unit: 'ms', status: 'good' },
          };
        }

        // For other roles without etablissementId, return empty data
        return {
          storage: { used: 0, total: 0, unit: 'GB' },
          records: { total: 0, students: 0, teachers: 0, parents: 0, other: 0 },
          backups: { last: new Date(), next: new Date(), status: 'pending' },
          performance: { responseTime: 0, unit: 'ms', status: 'pending' },
        };
      }

      // Determine cache key
      const cacheKey = `health-${etablissementId}`;

      // Try to get from cache first if useCache is true
      if (useCache) {
        const cachedHealth = this.cacheService.getHealth(cacheKey);
        if (cachedHealth) {
          return cachedHealth;
        }
      }

      // Get counts for different record types
      let studentCount = 0;
      let teacherCount = 0;
      let parentCount = 0;
      let otherCount = 0;

      try {
        // Get counts for the specific establishment
        studentCount = (await this.studentService.findAll(etablissementId))
          .length;
        teacherCount = (await this.teacherService.findAll(etablissementId))
          .length;
        parentCount = (await this.parentService.findAll(etablissementId))
          .length;
        // Other counts (admins, etc.)
        otherCount = (await this.adminService.findAll(etablissementId)).length;
      } catch (countError) {
        this.logger.error(
          `Error getting counts: ${countError.message}`,
          countError.stack,
        );
        // Continue with zero counts
      }

      const totalRecords =
        studentCount + teacherCount + parentCount + otherCount;

      // Mock values for storage, backups, and performance
      // In a real implementation, these would be calculated based on actual system metrics
      const storageUsed = 65;
      const storageTotal = 100;
      const lastBackup = new Date();
      lastBackup.setDate(lastBackup.getDate() - 1); // Yesterday
      const nextBackup = new Date();
      nextBackup.setDate(nextBackup.getDate() + 1); // Tomorrow
      const responseTime = 120;

      const healthData = {
        storage: {
          used: storageUsed,
          total: storageTotal,
          unit: 'GB',
        },
        records: {
          total: totalRecords,
          students: studentCount,
          teachers: teacherCount,
          parents: parentCount,
          other: otherCount,
        },
        backups: {
          last: lastBackup,
          next: nextBackup,
          status: 'healthy',
        },
        performance: {
          responseTime: responseTime,
          unit: 'ms',
          status: 'good',
        },
      };

      // Cache the result if useCache is true
      if (useCache) {
        this.cacheService.setHealth(
          etablissementId ? `health-${etablissementId}` : 'health-system',
          healthData,
        );
      }

      return healthData;
    } catch (error) {
      this.logger.error(
        `Error getting system health: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
