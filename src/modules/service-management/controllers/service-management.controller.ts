import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  BadRequestException,
  NotFoundException,
  Logger
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiBody
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { Role } from '../../../auth/enums/role.enum';
import { ServiceConfigurationService } from '../services/service-configuration.service';
import { ServiceRegistry } from '../services/service-registry.service';
import {
  UpdateServiceConfigDto,
  BulkUpdateServiceConfigDto,
  DependencyCheckDto,
  ServiceConfigResponseDto,
  DependencyCheckResultDto
} from '../dto/service-config.dto';
import {
  ServiceDefinitionDto,
  ServiceDefinitionListDto,
  DependencyGraphDto
} from '../dto/service-definition.dto';

@ApiTags('Service Management')
@Controller('service-management')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ServiceManagementController {
  private readonly logger = new Logger(ServiceManagementController.name);

  constructor(
    private serviceConfigService: ServiceConfigurationService,
    private serviceRegistry: ServiceRegistry,
  ) {}

  @Get('definitions')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get all service definitions' })
  @ApiResponse({
    status: 200,
    description: 'Service definitions retrieved successfully',
    type: ServiceDefinitionListDto
  })
  async getServiceDefinitions(): Promise<ServiceDefinitionListDto> {
    const services = this.serviceRegistry.getAllServices();
    return {
      services: services.map(service => ({
        id: service.id,
        name: service.name,
        category: service.category,
        isCore: service.isCore,
        dependencies: service.dependencies,
        optionalDependencies: service.optionalDependencies,
        compatibleRoles: service.compatibleRoles,
        description: service.description,
        features: service.features
      }))
    };
  }

  @Get('definitions/role/:role')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get service definitions compatible with a specific role' })
  @ApiParam({ name: 'role', enum: Role, description: 'User role' })
  @ApiResponse({
    status: 200,
    description: 'Role-compatible service definitions retrieved successfully',
    type: ServiceDefinitionListDto
  })
  async getServiceDefinitionsByRole(
    @Param('role') role: Role
  ): Promise<ServiceDefinitionListDto> {
    if (!Object.values(Role).includes(role)) {
      throw new BadRequestException(`Invalid role: ${role}`);
    }

    const services = this.serviceRegistry.getServicesByRole(role);
    return {
      services: services.map(service => ({
        id: service.id,
        name: service.name,
        category: service.category,
        isCore: service.isCore,
        dependencies: service.dependencies,
        optionalDependencies: service.optionalDependencies,
        compatibleRoles: service.compatibleRoles,
        description: service.description,
        features: service.features
      }))
    };
  }

  @Get('definitions/category/:category')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get service definitions by category' })
  @ApiParam({ name: 'category', description: 'Service category' })
  @ApiResponse({
    status: 200,
    description: 'Category service definitions retrieved successfully',
    type: ServiceDefinitionListDto
  })
  async getServiceDefinitionsByCategory(
    @Param('category') category: string
  ): Promise<ServiceDefinitionListDto> {
    const services = this.serviceRegistry.getServicesByCategory(category);
    return {
      services: services.map(service => ({
        id: service.id,
        name: service.name,
        category: service.category,
        isCore: service.isCore,
        dependencies: service.dependencies,
        optionalDependencies: service.optionalDependencies,
        compatibleRoles: service.compatibleRoles,
        description: service.description,
        features: service.features
      }))
    };
  }

  @Get('user/:userId/config')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get service configuration for a specific user' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User service configuration retrieved successfully',
    type: ServiceConfigResponseDto
  })
  async getUserServiceConfig(
    @Param('userId') userId: string
  ): Promise<ServiceConfigResponseDto> {
    try {
      const config = await this.serviceConfigService.getUserServiceConfig(userId);
      return config;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error getting service config for user ${userId}:`, error);
      throw new BadRequestException('Failed to retrieve user service configuration');
    }
  }

  @Get('my-config')
  @ApiOperation({ summary: 'Get service configuration for the current user' })
  @ApiResponse({
    status: 200,
    description: 'Current user service configuration retrieved successfully',
    type: ServiceConfigResponseDto
  })
  async getMyServiceConfig(
    @Request() req: any
  ): Promise<ServiceConfigResponseDto> {
    const userId = req.user.id;
    return this.getUserServiceConfig(userId);
  }

  @Patch('user/:userId/service/:serviceId')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Update service configuration for a specific user' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiParam({ name: 'serviceId', description: 'Service ID' })
  @ApiBody({ type: UpdateServiceConfigDto })
  @ApiResponse({
    status: 200,
    description: 'Service configuration updated successfully'
  })
  async updateUserServiceConfig(
    @Param('userId') userId: string,
    @Param('serviceId') serviceId: string,
    @Body() config: UpdateServiceConfigDto,
    @Request() req: any
  ): Promise<{ success: boolean; message: string }> {
    try {
      await this.serviceConfigService.updateUserServiceConfig(
        userId,
        serviceId,
        config,
        req.user.id
      );

      this.logger.log(`Service ${serviceId} updated for user ${userId} by ${req.user.id}`);
      return {
        success: true,
        message: `Service ${serviceId} configuration updated successfully`
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error updating service config for user ${userId}, service ${serviceId}:`, error);
      throw new BadRequestException('Failed to update service configuration');
    }
  }

  @Post('user/:userId/bulk-update')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Bulk update service configurations for a user' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiBody({ type: BulkUpdateServiceConfigDto })
  @ApiResponse({
    status: 200,
    description: 'Service configurations updated successfully'
  })
  async bulkUpdateUserServices(
    @Param('userId') userId: string,
    @Body() updates: BulkUpdateServiceConfigDto,
    @Request() req: any
  ): Promise<{ success: boolean; message: string; updatedServices: number }> {
    try {
      await this.serviceConfigService.bulkUpdateUserServices(
        userId,
        updates.services,
        req.user.id
      );

      const updatedCount = Object.keys(updates.services).length;
      this.logger.log(`Bulk updated ${updatedCount} services for user ${userId} by ${req.user.id}`);

      return {
        success: true,
        message: `Successfully updated ${updatedCount} service configurations`,
        updatedServices: updatedCount
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error bulk updating services for user ${userId}:`, error);
      throw new BadRequestException('Failed to update service configurations');
    }
  }

  @Post('dependency-check')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Check dependencies before enabling/disabling a service' })
  @ApiBody({ type: DependencyCheckDto })
  @ApiResponse({
    status: 200,
    description: 'Dependency check completed',
    type: DependencyCheckResultDto
  })
  async checkDependencies(
    @Body() request: DependencyCheckDto
  ): Promise<DependencyCheckResultDto> {
    try {
      const result = await this.serviceConfigService.checkDependencies(request);
      return result;
    } catch (error) {
      this.logger.error(`Error checking dependencies:`, error);
      throw new BadRequestException('Failed to check service dependencies');
    }
  }

  @Get('dependency-graph/:userId')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get service dependency graph for a user' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'Dependency graph retrieved successfully',
    type: DependencyGraphDto
  })
  async getDependencyGraph(
    @Param('userId') userId: string
  ): Promise<DependencyGraphDto> {
    try {
      const userConfig = await this.serviceConfigService.getUserServiceConfig(userId);
      const enabledServices = Object.keys(userConfig.services)
        .filter(serviceId => userConfig.services[serviceId].isEnabled);

      const graph = this.serviceRegistry.buildDependencyGraph(enabledServices);
      return graph;
    } catch (error) {
      this.logger.error(`Error building dependency graph for user ${userId}:`, error);
      throw new BadRequestException('Failed to build dependency graph');
    }
  }

  @Post('user/:userId/initialize')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Initialize default services for a user based on their role' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User services initialized successfully'
  })
  async initializeUserServices(
    @Param('userId') userId: string,
    @Request() req: any
  ): Promise<{ success: boolean; message: string }> {
    try {
      await this.serviceConfigService.initializeUserServices(userId);
      
      this.logger.log(`Initialized services for user ${userId} by ${req.user.id}`);
      return {
        success: true,
        message: 'User services initialized successfully'
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error initializing services for user ${userId}:`, error);
      throw new BadRequestException('Failed to initialize user services');
    }
  }

  @Get('categories')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get all service categories' })
  @ApiResponse({
    status: 200,
    description: 'Service categories retrieved successfully'
  })
  async getServiceCategories(): Promise<{ categories: string[] }> {
    const services = this.serviceRegistry.getAllServices();
    const categories = Array.from(new Set(services.map(service => service.category)));
    return { categories };
  }

  @Get('core-services')
  @Roles(Role.JERID_SCHOOL_ADMIN, Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get all core services (cannot be disabled)' })
  @ApiResponse({
    status: 200,
    description: 'Core services retrieved successfully',
    type: ServiceDefinitionListDto
  })
  async getCoreServices(): Promise<ServiceDefinitionListDto> {
    const coreServices = this.serviceRegistry.getCoreServices();
    return {
      services: coreServices.map(service => ({
        id: service.id,
        name: service.name,
        category: service.category,
        isCore: service.isCore,
        dependencies: service.dependencies,
        optionalDependencies: service.optionalDependencies,
        compatibleRoles: service.compatibleRoles,
        description: service.description,
        features: service.features
      }))
    };
  }
}