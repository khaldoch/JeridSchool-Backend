import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserServiceConfig } from '../entities/user-service-config.entity';
import { RoleServiceTemplate } from '../entities/role-service-template.entity';
import { ServiceRegistry } from './service-registry.service';
import { User } from '../../../gloabal/User.entity';
import { Role } from '../../../auth/enums/role.enum';
import {
  UserServiceConfiguration,
  ServiceConfig,
  DependencyCheckRequest,
  DependencyCheckResult,
  ValidationResult
} from '../interfaces/service.interface';

@Injectable()
export class ServiceConfigurationService {
  private readonly logger = new Logger(ServiceConfigurationService.name);

  constructor(
    @InjectRepository(UserServiceConfig)
    private userServiceConfigRepository: Repository<UserServiceConfig>,
    @InjectRepository(RoleServiceTemplate)
    private roleServiceTemplateRepository: Repository<RoleServiceTemplate>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private serviceRegistry: ServiceRegistry,
  ) {}

  async getUserServiceConfig(userId: string): Promise<UserServiceConfiguration> {
    // Get user to check role
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'role']
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Get existing configurations for user
    const configs = await this.userServiceConfigRepository.find({
      where: { userId }
    });

    // Get all services compatible with user's role
    const allServices = this.serviceRegistry.getServicesByRole(user.role);
    const userConfig: UserServiceConfiguration = {
      userId,
      services: {}
    };

    for (const service of allServices) {
      const existingConfig = configs.find(c => c.serviceId === service.id);
      
      if (existingConfig) {
        userConfig.services[service.id] = {
          isEnabled: existingConfig.isEnabled,
          features: existingConfig.features as Record<string, boolean>
        };
      } else {
        // Use default configuration from role template or service defaults
        const defaultConfig = await this.getDefaultConfigForRole(service.id, user.role);
        userConfig.services[service.id] = {
          isEnabled: defaultConfig?.isEnabled ?? (service.isCore ? true : false),
          features: defaultConfig?.features ?? {}
        };
      }
    }

    return userConfig;
  }

  async updateUserServiceConfig(
    userId: string,
    serviceId: string,
    config: Partial<ServiceConfig>,
    updatedBy?: string
  ): Promise<void> {
    // Validate user exists
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'role']
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Validate service exists and is compatible with user role
    const service = this.serviceRegistry.getService(serviceId);
    if (!service) {
      throw new NotFoundException(`Service with ID ${serviceId} not found`);
    }

    if (!service.compatibleRoles.includes(user.role)) {
      throw new BadRequestException(`Service ${serviceId} is not compatible with role ${user.role}`);
    }

    // Core services cannot be disabled
    if (service.isCore && config.isEnabled === false) {
      throw new BadRequestException(`Cannot disable core service: ${service.name}`);
    }

    // Validate dependencies if enabling service
    if (config.isEnabled === true) {
      const currentConfig = await this.getUserServiceConfig(userId);
      const enabledServices = Object.keys(currentConfig.services)
        .filter(id => currentConfig.services[id].isEnabled || id === serviceId);
      
      const validation = this.serviceRegistry.validateDependencies(serviceId, enabledServices);
      if (!validation.isValid) {
        throw new BadRequestException(`Cannot enable service: ${validation.errors.join(', ')}`);
      }
    }

    // Check if disabling this service would break other enabled services
    if (config.isEnabled === false) {
      const dependentServices = await this.findEnabledDependentServices(userId, serviceId);
      if (dependentServices.length > 0) {
        throw new BadRequestException(
          `Cannot disable service. Required by: ${dependentServices.join(', ')}`
        );
      }
    }

    // Validate features
    if (config.features && service.features) {
      const validFeatureIds = service.features.map(f => f.id);
      const invalidFeatures = Object.keys(config.features).filter(
        featureId => !validFeatureIds.includes(featureId)
      );
      
      if (invalidFeatures.length > 0) {
        throw new BadRequestException(
          `Invalid features for service ${serviceId}: ${invalidFeatures.join(', ')}`
        );
      }
    }

    // Update or create configuration
    const existingConfig = await this.userServiceConfigRepository.findOne({
      where: { userId, serviceId }
    });

    const configData = {
      userId,
      serviceId,
      isEnabled: config.isEnabled,
      features: config.features || existingConfig?.features || {},
      updatedBy,
      updatedAt: new Date()
    };

    if (existingConfig) {
      await this.userServiceConfigRepository.update(
        { userId, serviceId },
        configData
      );
    } else {
      await this.userServiceConfigRepository.save({
        ...configData,
        createdBy: updatedBy,
        createdAt: new Date()
      });
    }

    this.logger.log(`Updated service config for user ${userId}, service ${serviceId}: ${JSON.stringify(config)}`);
  }

  async bulkUpdateUserServices(
    userId: string,
    updates: Record<string, Partial<ServiceConfig>>,
    updatedBy?: string
  ): Promise<void> {
    // Validate all updates first
    for (const [serviceId, config] of Object.entries(updates)) {
      await this.validateServiceUpdate(userId, serviceId, config);
    }

    // Apply updates in dependency order
    const sortedUpdates = this.sortUpdatesByDependencies(updates);
    
    for (const [serviceId, config] of sortedUpdates) {
      await this.updateUserServiceConfig(userId, serviceId, config, updatedBy);
    }
  }

  async checkDependencies(request: DependencyCheckRequest): Promise<DependencyCheckResult> {
    const { userId, serviceId, action } = request;
    const service = this.serviceRegistry.getService(serviceId);
    
    if (!service) {
      return {
        canPerform: false,
        affectedServices: [],
        warnings: [],
        errors: [`Service ${serviceId} not found`]
      };
    }

    const currentConfig = await this.getUserServiceConfig(userId);
    const errors: string[] = [];
    const warnings: string[] = [];
    let affectedServices: string[] = [];

    if (action === 'enable') {
      // Check if dependencies are enabled
      const enabledServices = Object.keys(currentConfig.services)
        .filter(id => currentConfig.services[id].isEnabled);

      const validation = this.serviceRegistry.validateDependencies(serviceId, enabledServices);
      if (!validation.isValid) {
        errors.push(...validation.errors);
      }

      // Find services that would benefit from this service
      const optionalDependents = this.serviceRegistry.findOptionalDependentServices(serviceId);
      if (optionalDependents.length > 0) {
        warnings.push(`Enabling this service will enhance: ${optionalDependents.map(s => s.name).join(', ')}`);
      }
    } else if (action === 'disable') {
      // Check if other services depend on this one
      if (service.isCore) {
        errors.push(`Cannot disable core service: ${service.name}`);
      } else {
        const dependentServices = await this.findEnabledDependentServices(userId, serviceId);
        if (dependentServices.length > 0) {
          errors.push(`Required by enabled services: ${dependentServices.join(', ')}`);
          affectedServices = dependentServices;
        }

        // Check optional dependents
        const optionalDependents = await this.findEnabledOptionalDependentServices(userId, serviceId);
        if (optionalDependents.length > 0) {
          warnings.push(`Will reduce functionality for: ${optionalDependents.join(', ')}`);
          affectedServices.push(...optionalDependents);
        }
      }
    }

    return {
      canPerform: errors.length === 0,
      affectedServices: Array.from(new Set(affectedServices)),
      warnings,
      errors
    };
  }

  async initializeUserServices(userId: string): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'role']
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Get role-based templates
    const templates = await this.roleServiceTemplateRepository.find({
      where: { role: user.role }
    });

    // Get compatible services
    const compatibleServices = this.serviceRegistry.getServicesByRole(user.role);

    // Create configurations based on templates or defaults
    const configs: Partial<UserServiceConfig>[] = [];

    for (const service of compatibleServices) {
      const template = templates.find(t => t.serviceId === service.id);
      
      configs.push({
        userId,
        serviceId: service.id,
        isEnabled: template?.isEnabledByDefault ?? service.isCore,
        features: template?.features || {},
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    if (configs.length > 0) {
      await this.userServiceConfigRepository.save(configs);
      this.logger.log(`Initialized services for user ${userId} with role ${user.role}`);
    }
  }

  private async getDefaultConfigForRole(serviceId: string, role: Role): Promise<{ isEnabled: boolean; features: Record<string, boolean> } | null> {
    const template = await this.roleServiceTemplateRepository.findOne({
      where: { role, serviceId }
    });

    if (template) {
      return {
        isEnabled: template.isEnabledByDefault,
        features: template.features as Record<string, boolean>
      };
    }

    return null;
  }

  private async findEnabledDependentServices(userId: string, serviceId: string): Promise<string[]> {
    const userConfig = await this.getUserServiceConfig(userId);
    const dependentServices = this.serviceRegistry.findDependentServices(serviceId);
    
    return dependentServices
      .filter(service => userConfig.services[service.id]?.isEnabled)
      .map(service => service.name);
  }

  private async findEnabledOptionalDependentServices(userId: string, serviceId: string): Promise<string[]> {
    const userConfig = await this.getUserServiceConfig(userId);
    const optionalDependents = this.serviceRegistry.findOptionalDependentServices(serviceId);
    
    return optionalDependents
      .filter(service => userConfig.services[service.id]?.isEnabled)
      .map(service => service.name);
  }

  private async validateServiceUpdate(
    userId: string,
    serviceId: string,
    config: Partial<ServiceConfig>
  ): Promise<ValidationResult> {
    const service = this.serviceRegistry.getService(serviceId);
    if (!service) {
      return { isValid: false, errors: [`Service ${serviceId} not found`] };
    }

    if (service.isCore && config.isEnabled === false) {
      return { isValid: false, errors: [`Cannot disable core service: ${service.name}`] };
    }

    return { isValid: true, errors: [] };
  }

  private sortUpdatesByDependencies(updates: Record<string, Partial<ServiceConfig>>): Array<[string, Partial<ServiceConfig>]> {
    // Simple topological sort based on dependencies
    const sorted: Array<[string, Partial<ServiceConfig>]> = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (serviceId: string) => {
      if (visiting.has(serviceId)) {
        // Circular dependency, skip for now
        return;
      }
      
      if (visited.has(serviceId)) {
        return;
      }

      visiting.add(serviceId);
      
      const service = this.serviceRegistry.getService(serviceId);
      if (service) {
        // Visit dependencies first
        for (const dep of service.dependencies) {
          if (updates[dep]) {
            visit(dep);
          }
        }
      }

      visiting.delete(serviceId);
      visited.add(serviceId);
      
      if (updates[serviceId]) {
        sorted.push([serviceId, updates[serviceId]]);
      }
    };

    for (const serviceId of Object.keys(updates)) {
      visit(serviceId);
    }

    return sorted;
  }
}