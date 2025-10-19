import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceManagementController } from './controllers/service-management.controller';
import { ServiceConfigurationService } from './services/service-configuration.service';
import { ServiceRegistry } from './services/service-registry.service';
import { ServiceGuard } from './guards/service.guard';
import { UserServiceConfig } from './entities/user-service-config.entity';
import { RoleServiceTemplate } from './entities/role-service-template.entity';
import { ServiceDefinition } from './entities/service-definition.entity';
import { User } from '../../gloabal/User.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserServiceConfig,
      RoleServiceTemplate,
      ServiceDefinition,
      User
    ])
  ],
  controllers: [ServiceManagementController],
  providers: [
    ServiceConfigurationService,
    ServiceRegistry,
    ServiceGuard
  ],
  exports: [
    ServiceConfigurationService,
    ServiceRegistry,
    ServiceGuard
  ]
})
export class ServiceManagementModule {}