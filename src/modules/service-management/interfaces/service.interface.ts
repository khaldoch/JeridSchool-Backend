import { Role } from '../../../auth/enums/role.enum';

export interface ServiceFeature {
  id: string;
  name: string;
  description: string;
  isEnabledByDefault?: boolean;
}

export interface ServiceDefinition {
  id: string;
  name: string;
  category: ServiceCategory;
  isCore: boolean;
  dependencies: string[];
  optionalDependencies?: string[];
  compatibleRoles: Role[];
  description: string;
  features?: ServiceFeature[];
}

export interface ServiceConfig {
  isEnabled: boolean;
  features?: Record<string, boolean>;
}

export interface UserServiceConfiguration {
  userId: string;
  services: Record<string, ServiceConfig>;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
}

export interface DependencyCheckRequest {
  userId: string;
  serviceId: string;
  action: 'enable' | 'disable';
}

export interface DependencyCheckResult {
  canPerform: boolean;
  affectedServices: string[];
  warnings: string[];
  errors: string[];
}

export interface RoleServiceTemplate {
  role: Role;
  services: Record<string, ServiceConfig>;
}

export type ServiceCategory = 
  | 'core'
  | 'academic-management'
  | 'user-management'
  | 'academic-operations'
  | 'communication'
  | 'learning'
  | 'administrative'
  | 'support';

export interface ServiceNode {
  serviceId: string;
  status: 'enabled' | 'disabled' | 'required' | 'warning';
  position: { x: number; y: number };
}

export interface DependencyEdge {
  from: string;
  to: string;
  type: 'required' | 'optional' | 'conflicts';
}

export interface DependencyGraph {
  nodes: ServiceNode[];
  edges: DependencyEdge[];
  warnings: string[];
}