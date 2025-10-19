import {
  Controller,
  Get,
  UseGuards,
  Request,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { Roles } from '@/auth/decorators/roles.decorator';
import { Role } from '@/auth/enums/role.enum';
import { Public } from '@/auth/decorators/public.decorator';
import { TimetableService } from './timetable.service';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';

@Controller('current-session')
export class CurrentSessionController {
  constructor(private readonly timetableService: TimetableService) {}

  @Get('test')
  @Public()
  test() {
    return { message: 'Test endpoint is working!' };
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER)
  @ApiOperation({
    summary: 'Get current active session for the logged-in teacher',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the current active session or null if none is active',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - User not authenticated',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - User does not have the required role',
  })
  getCurrentSession(@Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    const teacherId = req.user.id;
    return this.timetableService.getCurrentSessionForTeacher(teacherId);
  }
}
