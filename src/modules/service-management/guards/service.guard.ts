import { Injectable, CanActivate, ExecutionContext, ForbiddenException, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ServiceConfigurationService } from '../services/service-configuration.service';
import { ServiceRegistry } from '../services/service-registry.service';

@Injectable()
export class ServiceGuard implements CanActivate {
  private readonly logger = new Logger(ServiceGuard.name);

  constructor(
    private serviceConfigService: ServiceConfigurationService,
    private serviceRegistry: ServiceRegistry,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredService = this.reflector.get<string>('service', context.getHandler());
    const requiredFeatures = this.reflector.get<string[]>('serviceFeatures', context.getHandler());
    
    if (!requiredService) {
      return true; // No service requirement
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.id) {
      this.logger.warn('ServiceGuard: No user found in request');
      return false;
    }

    try {
      // Get user's service configuration
      const userConfig = await this.serviceConfigService.getUserServiceConfig(user.id);
      const serviceConfig = userConfig.services[requiredService];

      if (!serviceConfig) {
        this.logger.warn(`ServiceGuard: Service ${requiredService} not found in user config for user ${user.id}`);
        throw new ForbiddenException(`Service ${requiredService} is not available for your account`);
      }

      if (!serviceConfig.isEnabled) {
        this.logger.warn(`ServiceGuard: Service ${requiredService} is disabled for user ${user.id}`);
        throw new ForbiddenException(`Service ${requiredService} is disabled for your account`);
      }

      // Check required features if specified
      if (requiredFeatures && requiredFeatures.length > 0) {
        const userFeatures = serviceConfig.features || {};
        const missingFeatures = requiredFeatures.filter(feature => !userFeatures[feature]);
        
        if (missingFeatures.length > 0) {
          this.logger.warn(`ServiceGuard: Missing features ${missingFeatures.join(', ')} for service ${requiredService}, user ${user.id}`);
          throw new ForbiddenException(`Required features are not enabled: ${missingFeatures.join(', ')}`);
        }
      }

      // Check if user's role is compatible with the service
      const service = this.serviceRegistry.getService(requiredService);
      if (service && !service.compatibleRoles.includes(user.role)) {
        this.logger.warn(`ServiceGuard: User role ${user.role} is not compatible with service ${requiredService}`);
        throw new ForbiddenException(`Your role does not have access to this service`);
      }

      return true;
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw error;
      }
      
      this.logger.error(`ServiceGuard: Error checking service access for user ${user.id}, service ${requiredService}:`, error);
      throw new ForbiddenException('Unable to verify service access');
    }
  }
}