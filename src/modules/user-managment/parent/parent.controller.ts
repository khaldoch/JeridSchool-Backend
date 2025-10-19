import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Patch,
  Request,
  Delete,
  BadRequestException,
  UnauthorizedException,
  Query,
} from '@nestjs/common';
import { ParentService } from './parent.service';
import { CreateParentDto } from './dto/create-parent.dto';
import { UpdateParentDto } from './dto/update-parent.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { Parent } from './entities/parent.entity';
import { validate as validateUUID } from 'uuid';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from '@/auth/enums/role.enum';
import { RequestWithUser } from 'src/auth/middleware/user-info.middleware';
import { Student } from '../student/entities/student.entity';

@ApiTags('Parent')
@Controller('parent')
export class ParentController {
  constructor(private readonly parentService: ParentService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new parent' })
  @ApiResponse({
    status: 201,
    description: 'Parent created successfully',
    type: Parent,
  })
  @Roles(Role.ADMIN)
  @ApiResponse({ status: 400, description: 'Invalid data provided' })
  create(
    @Body() createParentDto: CreateParentDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }
    // Validate UUID format
    if (createParentDto.studentIds) {
      createParentDto.studentIds = createParentDto.studentIds.map((id) => {
        try {
          return validateUUID(id) ? id : null;
        } catch {
          throw new BadRequestException(`Invalid UUID format: ${id}`);
        }
      });
    }

    // Log user details for debugging
    console.log('User creating parent:', {
      id: req.user.id,
      role: req.user.role,
      etablissementId: req.user.etablissementId,
    });

    // For ADMIN role, always use their establishment ID
    if (req.user.role === Role.ADMIN) {
      // Check if the admin has an establishment ID
      if (!req.user.etablissementId) {
        console.error('Admin user has no etablissementId:', req.user);
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }

      // Override any provided etablissementId with the admin's establishment
      createParentDto.etablissementId = req.user.etablissementId;
      console.log(
        'Using admin etablissementId for parent creation:',
        createParentDto.etablissementId,
      );
    } else if (req.user.role === Role.SUPER_ADMIN) {
      // If etablissementId is not set, and user is SuperAdmin, select first from etablissements
      let etablissementId = createParentDto.etablissementId;
      if (!etablissementId) {
        const etablissements = (req.user as any).etablissements || [];
        if (Array.isArray(etablissements) && etablissements.length > 0) {
          etablissementId = etablissements[0].id;
          console.log(
            'Selected etablissementId from SuperAdmin etablissements:',
            etablissementId,
          );
        } else {
          console.error('No etablissements found for SuperAdmin in req.user');
          throw new BadRequestException(
            'SuperAdmin has no associated etablissements. Please create an establishment first.',
          );
        }
      }

      if (!etablissementId) {
        console.error('No etablissementId set for parent creation:', req.user);
        throw new BadRequestException(
          'No etablissementId set for parent creation. Please create an establishment first.',
        );
      }

      console.log(
        'Setting etablissementId for parent creation:',
        etablissementId,
      );
      createParentDto.etablissementId = etablissementId;
    }

    // The RolesGuard will handle the SUPER_ADMIN role check
    createParentDto.createdBy = req.user.id;
    return this.parentService.create(createParentDto);
  }
  @Get()
  @ApiOperation({ summary: 'Get all parents in the establishment' })
  @ApiResponse({
    status: 200,
    description: 'List of all parents in the establishment',
    type: [Parent],
  })
  @Roles(Role.ADMIN)
  findAll(@Request() req: RequestWithUser) {
    // For ADMIN role, only return parents from their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      return this.parentService.findAll(req.user.etablissementId);
    }
    // For SUPER_ADMIN, check if they have an etablissementId in the request
    else if (req.user.role === Role.SUPER_ADMIN) {
      // If they have etablissements in their user object, use the first one
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.parentService.findAll(etablissements[0].id);
      }
      // If no establishment is specified, return all parents (but warn in logs)
      console.warn(
        'SuperAdmin requesting all parents without specifying an establishment',
      );
      return this.parentService.findAll();
    }

    // Fallback (should not happen due to roles guard)
    return this.parentService.findAll();
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get a parent by id' })
  @ApiResponse({ status: 200, description: 'Parent found', type: Parent })
  @ApiResponse({ status: 404, description: 'Parent not found' })
  findOne(@Param('id') id: string, @Request() req: RequestWithUser) {
    // For ADMIN role, only allow access to parents in their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      return this.parentService.findOne(id, req.user.etablissementId);
    }
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    else if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.parentService.findOne(id, etablissements[0].id);
      }
    }

    return this.parentService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.PARENT)
  @ApiOperation({ summary: 'Update a parent by id' })
  @ApiResponse({
    status: 200,
    description: 'Parent updated successfully',
    type: Parent,
  })
  @ApiResponse({ status: 404, description: 'Parent not found' })
  update(
    @Param('id') id: string,
    @Body() updateParentDto: UpdateParentDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // For ADMIN role, only allow updates to parents in their establishment
    let etablissementId: string | undefined;

    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      etablissementId = req.user.etablissementId;
      updateParentDto.establishmentId = etablissementId;
    }
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    else if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
        if (!updateParentDto.establishmentId) {
          updateParentDto.establishmentId = etablissementId;
        }
      }
    }

    updateParentDto.updatedBy = req.user.id;
    return this.parentService.update(id, updateParentDto, etablissementId);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete a parent by id' })
  @ApiResponse({ status: 200, description: 'Parent removed successfully' })
  @ApiResponse({ status: 404, description: 'Parent not found' })
  remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    // For ADMIN role, only allow deletion of parents in their establishment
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

    return this.parentService.remove(id, etablissementId);
  }

  @Get('search-by-name')
  @Roles(Role.ADMIN, Role.TEACHER)
  @ApiOperation({ summary: 'Search for students and parents by name' })
  @ApiQuery({ name: 'term', required: true, description: 'Search term' })
  @ApiQuery({
    name: 'roles',
    required: false,
    description: 'Filter by roles (comma separated)',
    example: 'Student,Parent',
  })
  async searchUsers(
    @Query('term') term: string,
    @Request() req: RequestWithUser,
  ) {
    const results = [];

    // For ADMIN and TEACHER roles, only search within their establishment
    let etablissementId: string | undefined;

    if (req.user.role === Role.ADMIN || req.user.role === Role.TEACHER) {
      if (!req.user.etablissementId) {
        console.error(
          `${req.user.role} user has no etablissementId:`,
          req.user,
        );
        throw new BadRequestException(
          `${req.user.role} user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.`,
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

    const parents = await this.parentService.searchByName(
      term,
      etablissementId,
    );
    results.push(...parents);

    return results;
  }

  @Get(':id/children-attendance')
  @Roles(Role.ADMIN, Role.PARENT)
  @ApiOperation({
    summary: 'Get all children of a parent with their attendance records',
  })
  @ApiResponse({
    status: 200,
    description: 'List of children with attendance records',
  })
  @ApiQuery({
    name: 'startDate',
    description: 'Start date (YYYY-MM-DD)',
    required: false,
    type: 'string',
  })
  @ApiQuery({
    name: 'endDate',
    description: 'End date (YYYY-MM-DD)',
    required: false,
    type: 'string',
  })
  getChildrenWithAttendance(
    @Param('id') id: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Request() req?: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Check if the user is the parent themselves or an admin
    const isParentThemselves =
      req.user.id === id && req.user.role === Role.PARENT;
    const isAdmin =
      req.user.role === Role.ADMIN || req.user.role === Role.SUPER_ADMIN;

    if (!isParentThemselves && !isAdmin) {
      throw new UnauthorizedException(
        "Not authorized to view this parent's children",
      );
    }

    return this.parentService.getChildrenWithAttendance(id, startDate, endDate);
  }

  @Get(':id/students')
  @Roles(Role.ADMIN, Role.PARENT, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get all students of a parent' })
  @ApiResponse({
    status: 200,
    description: 'List of students for the specified parent',
    type: [Student],
  })
  @ApiResponse({ status: 404, description: 'Parent not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getChildren(
    @Param('id') id: string,
    @Request() req: RequestWithUser,
  ): Promise<Student[]> {
    if (!validateUUID(id)) {
      throw new BadRequestException(`Invalid parent ID format: ${id}`);
    }

    // If the authenticated user is a PARENT, they can only view their own children
    if (req.user.role === Role.PARENT && req.user.id !== id) {
      throw new UnauthorizedException(
        'Parents can only view their own children',
      );
    }

    let etablissementId: string | undefined;

    // For ADMIN role, only allow access to students in their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      etablissementId = req.user.etablissementId;
    } else if (req.user.role === Role.SUPER_ADMIN) {
      // For SUPER_ADMIN, if they have etablissements in their user object, use the first one
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
      }
    }

    // Call the service method to get the children
    return this.parentService.getChildren(id, etablissementId);
  }
}
