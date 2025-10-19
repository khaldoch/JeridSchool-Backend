import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../../../auth/enums/role.enum';
import { ServiceCategory } from '../interfaces/service.interface';

export class ServiceFeatureDto {
  @ApiProperty({ description: 'Feature ID' })
  id: string;

  @ApiProperty({ description: 'Feature name' })
  name: string;

  @ApiProperty({ description: 'Feature description' })
  description: string;

  @ApiProperty({ description: 'Whether feature is enabled by default' })
  isEnabledByDefault?: boolean;
}

export class ServiceDefinitionDto {
  @ApiProperty({ description: 'Service ID' })
  id: string;

  @ApiProperty({ description: 'Service name' })
  name: string;

  @ApiProperty({ description: 'Service category', enum: [
    'core', 'academic-management', 'user-management', 'academic-operations',
    'communication', 'learning', 'administrative', 'support'
  ]})
  category: ServiceCategory;

  @ApiProperty({ description: 'Whether service is core (cannot be disabled)' })
  isCore: boolean;

  @ApiProperty({ description: 'Required service dependencies' })
  dependencies: string[];

  @ApiProperty({ description: 'Optional service dependencies' })
  optionalDependencies?: string[];

  @ApiProperty({ description: 'Compatible user roles', enum: Role, isArray: true })
  compatibleRoles: Role[];

  @ApiProperty({ description: 'Service description' })
  description: string;

  @ApiProperty({ description: 'Available service features', type: [ServiceFeatureDto] })
  features?: ServiceFeatureDto[];
}

export class ServiceDefinitionListDto {
  @ApiProperty({ description: 'List of service definitions', type: [ServiceDefinitionDto] })
  services: ServiceDefinitionDto[];
}

export class DependencyGraphDto {
  @ApiProperty({ description: 'Service nodes in the dependency graph' })
  nodes: Array<{
    id: string;
    label: string;
    isEnabled: boolean;
    isCore: boolean;
    category: ServiceCategory;
  }>;

  @ApiProperty({ description: 'Dependency edges' })
  edges: Array<{
    from: string;
    to: string;
    type: 'required' | 'optional';
  }>;
}