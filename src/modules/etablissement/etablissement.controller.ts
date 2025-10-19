import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  NotFoundException,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { EtablissementService } from './etablissement.service';
import { CreateEtablissementDto } from './dto/create-etablissement.dto';
import { UpdateEtablissementDto } from './dto/update-etablissement.dto';
import { Etablissement } from './entities/etablissement.entity';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { Role } from '@/auth/enums/role.enum';
import { EtablissementDTO } from './dto/etablissement.dto';
import { Public } from '@/auth/decorators/public.decorator';

@ApiTags('Establishments')
@Controller('etablissement')
// Remove the class-level guard to ensure public endpoints work
// @UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class EtablissementController {
  constructor(private readonly etablissementService: EtablissementService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN) // Allow both ADMIN and SUPER_ADMIN to create establishments
  @ApiOperation({ summary: 'Create a new establishment' })
  @ApiResponse({
    status: 201,
    description: 'The establishment has been successfully created.',
    type: Etablissement,
  })
  async create(
    @Body() createEtablissementDto: CreateEtablissementDto,
    @Req() req: any,
  ): Promise<Etablissement> {
    try {
      console.log(
        'Creating establishment with data:',
        JSON.stringify(createEtablissementDto),
      );

      // Set the superAdminId from the JWT token if not provided
      if (!createEtablissementDto.superAdminId && req.user && req.user.id) {
        console.log(`Setting superAdminId from JWT token: ${req.user.id}`);
        createEtablissementDto.superAdminId = req.user.id;
      }

      return await this.etablissementService.create(createEtablissementDto);
    } catch (error) {
      console.error('Error creating establishment:', error);
      throw error;
    }
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN) // Only SUPER_ADMIN can fetch their own establishments
  @ApiOperation({
    summary: 'Get all etablissements for the current SuperAdmin',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns all etablissements for the authenticated SuperAdmin',
    type: [EtablissementDTO],
  })
  findAll(@Req() req: any) {
    // req.user.id is set by the JWT middleware
    return this.etablissementService.findBySuperAdmin(req.user.id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN) // Allow both ADMIN and SUPER_ADMIN to fetch a specific establishment
  @ApiOperation({ summary: 'Get establishment by id' })
  @ApiResponse({
    status: 200,
    description: 'Return the establishment.',
    type: Etablissement,
  })
  @ApiResponse({ status: 404, description: 'Establishment not found.' })
  findOne(@Param('id') id: string): Promise<Etablissement> {
    return this.etablissementService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN) // Only SUPER_ADMIN can update an establishment
  @ApiOperation({ summary: 'Update establishment by id' })
  @ApiResponse({
    status: 200,
    description: 'The establishment has been successfully updated.',
    type: Etablissement,
  })
  @ApiResponse({ status: 404, description: 'Establishment not found.' })
  update(
    @Param('id') id: string,
    @Body() updateEtablissementDto: UpdateEtablissementDto,
  ): Promise<Etablissement> {
    return this.etablissementService.update(id, updateEtablissementDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN) // Only SUPER_ADMIN can delete an establishment
  @ApiOperation({ summary: 'Delete establishment by id' })
  @ApiResponse({
    status: 200,
    description: 'The establishment has been successfully deleted.',
  })
  @ApiResponse({ status: 404, description: 'Establishment not found.' })
  remove(@Param('id') id: string): Promise<void> {
    return this.etablissementService.remove(id);
  }

  @Get('super-admin/:superAdminId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN) // Only SUPER_ADMIN can fetch establishments by SuperAdmin ID
  @ApiOperation({ summary: 'Get etablissements by SuperAdmin ID' })
  @ApiResponse({
    status: 200,
    description:
      'Returns all etablissements associated with the specified SuperAdmin',
    type: [EtablissementDTO],
  })
  @ApiResponse({
    status: 404,
    description: 'No etablissements found for this SuperAdmin',
  })
  async getEtablissementsBySuperAdmin(
    @Param('superAdminId') superAdminId: string,
  ): Promise<EtablissementDTO[]> {
    return this.etablissementService.findBySuperAdmin(superAdminId);
  }

  @Post(':id/update-stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN) // Allow both SUPER_ADMIN and ADMIN to update stats
  @ApiOperation({ summary: 'Update establishment statistics' })
  @ApiResponse({
    status: 200,
    description: 'The establishment statistics have been successfully updated.',
    type: Etablissement,
  })
  @ApiResponse({ status: 404, description: 'Establishment not found.' })
  async updateStats(@Param('id') id: string): Promise<Etablissement> {
    return this.etablissementService.updateStats(id);
  }

  @Get('url/:url')
  @Public() // This endpoint is public and does not require JWT authentication
  @ApiOperation({ summary: 'Get establishment by URL' })
  @ApiResponse({
    status: 200,
    description: 'Return the establishment by URL.',
    type: Etablissement,
  })
  @ApiResponse({ status: 404, description: 'Establishment not found.' })
  async findByUrl(@Param('url') url: string): Promise<Etablissement> {
    console.log(`Controller: Finding establishment with URL: ${url}`);

    if (!url || url.trim() === '') {
      throw new NotFoundException(
        'URL parameter is required and cannot be empty',
      );
    }

    try {
      const result = await this.etablissementService.findByUrl(url);

      // Only return active establishments
      if (!result.isActive) {
        throw new NotFoundException(
          `Establishment with URL "${url}" exists but is not active`,
        );
      }

      console.log(`Controller: Found establishment: ${result.name}`);
      return result;
    } catch (error) {
      console.error(
        `Error finding establishment with URL "${url}":`,
        error.message,
      );

      // Rethrow with a clearer message
      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new NotFoundException(
        `Establishment with URL "${url}" not found or is not accessible`,
      );
    }
  }
}
