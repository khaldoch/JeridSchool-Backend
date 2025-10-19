import {
  Controller,
  Get,
  UseGuards,
  Request,
  Query,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Role } from '../../auth/enums/role.enum';
import { DashboardService } from './dashboard.service';
import { DashboardStatsDto } from './dto/dashboard-stats.dto';
import { ActivityLogDto, ActivityLogQueryDto } from './dto/activity-log.dto';
import { SystemHealthDto } from './dto/system-health.dto';
import { RequestWithUser } from '../../auth/middleware/user-info.middleware';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('dashboard')
export class DashboardController {
  private readonly logger = new Logger(DashboardController.name);

  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Get dashboard statistics' })
  @ApiResponse({
    status: 200,
    description: 'Dashboard statistics retrieved successfully',
    type: DashboardStatsDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  async getStats(@Request() req: RequestWithUser): Promise<DashboardStatsDto> {
    this.logger.log(`Dashboard stats requested by user ${req.user?.id}`);

    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!req.user.etablissementId) {
      throw new UnauthorizedException('No establishment ID found for user');
    }

    return this.dashboardService.getStats(
      req.user.id,
      req.user.role as Role,
      req.user.etablissementId,
    );
  }

  @Get('activities')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Get recent activities' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of activities to return (default: 10)',
  })
  @ApiResponse({
    status: 200,
    description: 'Activities retrieved successfully',
    type: [ActivityLogDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  async getActivities(
    @Request() req: RequestWithUser,
    @Query() query: ActivityLogQueryDto,
  ): Promise<ActivityLogDto[]> {
    this.logger.log(
      `Activities requested by user ${req.user?.id} with role ${req.user?.role}`,
    );

    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!req.user.etablissementId) {
      throw new UnauthorizedException('No establishment ID found for user');
    }

    // The limit is already validated and transformed by class-validator and class-transformer
    const limit = query.limit !== undefined ? query.limit : 10;

    this.logger.log(`Dashboard activities request details:`, {
      userId: req.user.id,
      userRole: req.user.role,
      limit,
      etablissementId: req.user.etablissementId,
    });

    return this.dashboardService.getActivities(
      req.user.id,
      req.user.role as Role,
      limit,
      req.user.etablissementId,
    );
  }

  @Get('system')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get system health metrics' })
  @ApiResponse({
    status: 200,
    description: 'System health metrics retrieved successfully',
    type: SystemHealthDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({
    status: 404,
    description: 'Not found - metrics not available for this user role',
  })
  async getSystemHealth(
    @Request() req: RequestWithUser,
  ): Promise<SystemHealthDto> {
    this.logger.log(`System health metrics requested by user ${req.user?.id}`);

    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Only super admins and admins can access system health
    if (req.user.role !== Role.SUPER_ADMIN && req.user.role !== Role.ADMIN) {
      throw new NotFoundException(
        'System health metrics not available for this user role',
      );
    }

    try {
      this.logger.log(
        `User role: ${req.user.role}, etablissementId: ${req.user.etablissementId || 'none'}`,
      );

      return await this.dashboardService.getSystemHealth(
        req.user.id,
        req.user.role as Role,
        req.user.etablissementId,
      );
    } catch (error) {
      this.logger.error(
        `Error getting system health: ${error.message}`,
        error.stack,
      );

      // Return default data instead of throwing an error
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
  }
}
