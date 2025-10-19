import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Request,
  UnauthorizedException,
  BadRequestException,
  UseGuards,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/auth/guards/roles.guard';
import { Roles } from '@/auth/decorators/roles.decorator';
import { Role } from '@/auth/enums/role.enum';
import { GradeService } from './grade.service';
import { CreateGradeDto } from './dto/create-grade.dto';
import { UpdateGradeDto } from './dto/update-grade.dto';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';

@ApiTags('grade')
@Controller('grade')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class GradeController {
  constructor(private readonly gradeService: GradeService) {}

  @Post()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a new grade' })
  @ApiResponse({
    status: 201,
    description: 'The grade has been successfully created.',
  })
  @ApiResponse({ status: 400, description: 'Invalid input data.' })
  create(
    @Body() createGradeDto: CreateGradeDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    createGradeDto.createdBy = req.user.id;

    // The etablissementId will be set by middleware or from the user's context
    if (!req.user.etablissementId) {
      console.error(`${req.user.role} user has no etablissementId:`, req.user);
      throw new BadRequestException(
        `${req.user.role} user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.`,
      );
    }

    // Pass the etablissementId to the service
    return this.gradeService.create(createGradeDto, req.user.etablissementId);
  }

  @Get()
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Retrieve all grades in the establishment' })
  @ApiResponse({
    status: 200,
    description: 'A list of grades in the establishment.',
  })
  findAll(
    @Request() req: RequestWithUser,
    @Query('includeClasses') includeClasses?: string,
  ) {
    // Convert string parameter to boolean
    const shouldIncludeClasses = includeClasses === 'true';

    // For ADMIN and TEACHER roles, only return grades from their establishment
    if (req.user.role === Role.ADMIN || req.user.role === Role.TEACHER) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          `${req.user.role} user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.`,
        );
      }
      return this.gradeService.findAll(
        req.user.etablissementId,
        shouldIncludeClasses,
      );
    }
    // For SUPER_ADMIN, check if they have an etablissementId in the request
    else if (req.user.role === Role.SUPER_ADMIN) {
      // If they have etablissements in their user object, use the first one
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.gradeService.findAll(
          etablissements[0].id,
          shouldIncludeClasses,
        );
      }
      // If no establishment is specified, return all grades (but warn in logs)
      console.warn(
        'SuperAdmin requesting all grades without specifying an establishment',
      );
      return this.gradeService.findAll(undefined, shouldIncludeClasses);
    }

    // Fallback (should not happen due to roles guard)
    return this.gradeService.findAll(undefined, shouldIncludeClasses);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Retrieve a grade by ID' })
  @ApiResponse({
    status: 200,
    description: 'The grade has been successfully retrieved.',
  })
  @ApiResponse({ status: 404, description: 'Grade not found.' })
  findOne(
    @Param('id') id: string,
    @Request() req: RequestWithUser,
    @Query('includeClasses') includeClasses?: string,
  ) {
    // Convert string parameter to boolean
    const shouldIncludeClasses = includeClasses === 'true';
    // For ADMIN and TEACHER roles, only allow access to grades in their establishment
    if (req.user.role === Role.ADMIN || req.user.role === Role.TEACHER) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          `${req.user.role} user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.`,
        );
      }
      return this.gradeService.findOne(
        id,
        req.user.etablissementId,
        shouldIncludeClasses,
      );
    }
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    else if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.gradeService.findOne(
          id,
          etablissements[0].id,
          shouldIncludeClasses,
        );
      }
    }

    return this.gradeService.findOne(id, undefined, shouldIncludeClasses);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a grade by ID' })
  @ApiResponse({
    status: 200,
    description: 'The grade has been successfully updated.',
  })
  @ApiResponse({ status: 404, description: 'Grade not found.' })
  update(
    @Param('id') id: string,
    @Body() updateGradeDto: UpdateGradeDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // The etablissementId will be set by middleware or from the user's context
    if (!req.user.etablissementId) {
      console.error(`${req.user.role} user has no etablissementId:`, req.user);
      throw new BadRequestException(
        `${req.user.role} user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.`,
      );
    }

    // We'll use the user's etablissementId for filtering in the service
    const etablissementId = req.user.etablissementId;

    updateGradeDto.updatedBy = req.user.id;
    // Get the includeClasses parameter from the query string if available
    const includeClasses = req.query.includeClasses === 'true';

    return this.gradeService.update(
      id,
      updateGradeDto,
      etablissementId,
      includeClasses,
    );
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a grade by ID' })
  @ApiResponse({
    status: 200,
    description: 'The grade has been successfully deleted.',
  })
  @ApiResponse({ status: 404, description: 'Grade not found.' })
  remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    // For ADMIN role, only allow deletion of grades in their establishment
    let etablissementId: string | undefined;

    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      etablissementId = req.user.etablissementId;
    }
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    else if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
      }
    }

    return this.gradeService.remove(id, etablissementId);
  }
}
