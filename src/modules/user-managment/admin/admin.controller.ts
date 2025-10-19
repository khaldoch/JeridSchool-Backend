import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  NotFoundException,
  Headers,
  UseGuards,
  Request,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Admin } from './entities/admin.entity';
import { RequestWithUser } from 'src/auth/middleware/user-info.middleware';
import { Roles } from '@/auth/decorators/roles.decorator';
import { Role } from '@/auth/enums/role.enum';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/auth/guards/roles.guard';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a new admin' })
  @ApiResponse({
    status: 201,
    description: 'The admin has been successfully created.',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request or validation error',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        error: { type: 'string', example: 'Bad Request' },
        message: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              field: { type: 'string', example: 'cin' },
              message: {
                type: 'string',
                example: 'Admin with this cin already exists',
              },
            },
          },
        },
      },
    },
  })
  async create(
    @Body() createAdminDto: CreateAdminDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log user details for debugging
    console.log('User creating admin:', {
      id: req.user.id,
      role: req.user.role,
    });

    // Debug: Log the full req.user object before the check
    console.log('DEBUG req.user in admin create:', req.user);

    // If etablissementId is not set, and user is SuperAdmin, select first from etablissements
    let etablissementId = createAdminDto.etablissementId;
    if (!etablissementId && req.user.role === Role.SUPER_ADMIN) {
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
      console.error('No etablissementId set for admin creation:', req.user);
      throw new BadRequestException(
        'No etablissementId set for admin creation. Please create an establishment first.',
      );
    }

    console.log('Setting etablissementId for admin creation:', etablissementId);
    createAdminDto.etablissementId = etablissementId;
    createAdminDto.createdBy = req.user.id;
    return this.adminService.create(createAdminDto);
  }

  @Roles(Role.SUPER_ADMIN)
  @Get('/etablissement')
  @ApiOperation({ summary: 'Get all admins enrolled in this etablissement' })
  @ApiResponse({
    status: 200,
    description: 'List of all admins enrolled in this etablissement.',
    type: [Admin],
  })
  @ApiResponse({ status: 404, description: 'Not Found' })
  async findByEtablissement(
    @Headers('etablissementId') etablissementId: string,
  ) {
    if (!etablissementId) {
      throw new NotFoundException('Etablissement ID is missing in headers');
    }
    return this.adminService.findByEtablissement(etablissementId);
  }
  @Get()
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get all admins in the establishment' })
  @ApiResponse({
    status: 200,
    description: 'List of all admins in the establishment.',
    type: [Admin],
  })
  @ApiResponse({ status: 404, description: 'Not Found' })
  findAll(@Request() req: RequestWithUser) {
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    if (req.user.role === Role.SUPER_ADMIN) {
      // If they have etablissements in their user object, use the first one
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        return this.adminService.findAll(etablissements[0].id);
      }
      // If no establishment is specified, return an empty array
      console.warn(
        'SuperAdmin requesting all admins without specifying an establishment - returning empty array',
      );
      return []; // Return empty array instead of all admins
    }

    // Fallback (should not happen due to roles guard)
    return this.adminService.findAll();
  }

  @Get(':id')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get a specific admin by ID' })
  @ApiResponse({
    status: 200,
    description: 'The admin has been successfully retrieved.',
    type: Admin,
  })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  findOne(@Param('id') id: string, @Request() req: RequestWithUser) {
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    let etablissementId: string | undefined;

    if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
      } else {
        // If SuperAdmin has no establishment, throw a 404
        throw new NotFoundException(
          'Admin not found - SuperAdmin has no associated establishment',
        );
      }
    }

    return this.adminService.findOne(id, etablissementId);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update an existing admin' })
  @ApiResponse({
    status: 200,
    description: 'The admin has been successfully updated.',
    type: Admin,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request or validation error',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        error: { type: 'string', example: 'Bad Request' },
        message: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              field: { type: 'string', example: 'cin' },
              message: {
                type: 'string',
                example: 'Admin with this cin already exists',
              },
            },
          },
        },
      },
    },
  })
  async update(
    @Param('id') id: string,
    @Body() updateAdminDto: UpdateAdminDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log user details for debugging
    console.log('User updating admin:', {
      id: req.user.id,
      role: req.user.role,
    });

    // If establishmentId is not set in the DTO, and user is SuperAdmin, select first from etablissements
    let etablissementId = updateAdminDto.establishmentId;
    if (!etablissementId && req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
        console.log(
          'Selected etablissementId from SuperAdmin etablissements for update:',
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
      console.error('No etablissementId set for admin update:', req.user);
      throw new BadRequestException(
        'No etablissementId set for admin update. Please specify an establishment.',
      );
    }

    console.log('Setting establishmentId for admin update:', etablissementId);
    updateAdminDto.establishmentId = etablissementId;
    updateAdminDto.updatedBy = req.user.id;

    return this.adminService.update(id, updateAdminDto, etablissementId);
  }

  @Patch('/reset/:id')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ 
    summary: 'Reset admin information', 
    description: 'Reset admin information with partial updates. Only provided non-empty fields will be updated. If password is provided, new credentials will be sent via email.' 
  })
  @ApiResponse({
    status: 200,
    description: 'The admin has been successfully reset.',
    type: Admin,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request or validation error',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        error: { type: 'string', example: 'Bad Request' },
        message: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              field: { type: 'string', example: 'cin' },
              message: {
                type: 'string',
                example: 'Admin with this cin already exists',
              },
            },
          },
        },
      },
    },
  })
  async resetAdmin(
    @Param('id') id: string,
    @Body() resetAdminDto: UpdateAdminDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log user details for debugging
    console.log('User resetting admin:', {
      id: req.user.id,
      role: req.user.role,
    });

    // If establishmentId is not set in the DTO, and user is SuperAdmin, select first from etablissements
    let etablissementId = resetAdminDto.establishmentId;
    if (!etablissementId && req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
        console.log(
          'Selected etablissementId from SuperAdmin etablissements for reset:',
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
      console.error('No etablissementId set for admin reset:', req.user);
      throw new BadRequestException(
        'No etablissementId set for admin reset. Please specify an establishment.',
      );
    }

    console.log('Setting establishmentId for admin reset:', etablissementId);
    resetAdminDto.establishmentId = etablissementId;
    resetAdminDto.updatedBy = req.user.id;

    return this.adminService.resetAdmin(id, resetAdminDto, etablissementId);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete an admin' })
  @ApiResponse({
    status: 200,
    description: 'The admin has been successfully deleted.',
  })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  async remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log user details for debugging
    console.log('User deleting admin:', {
      id: req.user.id,
      role: req.user.role,
    });

    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    let etablissementId: string | undefined;

    if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
        console.log(
          'Selected etablissementId for admin deletion:',
          etablissementId,
        );
      } else {
        console.warn('SuperAdmin has no associated etablissements');
        throw new NotFoundException(
          'Admin not found - SuperAdmin has no associated establishment',
        );
      }
    }

    await this.adminService.remove(id, etablissementId);
    return { message: 'Admin successfully deleted' };
  }

  @Patch('/toggle/:id')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Toggle activity of existing admin' })
  @ApiResponse({
    status: 200,
    description: 'The admin has been successfully Toggled .',
    type: Admin,
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  toggleStatus(@Param('id') id: string, @Request() req: RequestWithUser) {
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    let etablissementId: string | undefined;

    if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
      } else {
        throw new NotFoundException(
          'Admin not found - SuperAdmin has no associated establishment',
        );
      }
    }

    return this.adminService.toggleStatus(id, etablissementId);
  }
}
