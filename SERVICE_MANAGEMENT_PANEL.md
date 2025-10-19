# Service Management Panel - NEXT Vision Jerid School System

## Overview

This document outlines a comprehensive service management panel that allows administrators to selectively enable/disable services for individual users or user groups within the NEXT Vision Jerid School Management System. The panel provides granular control over feature access while maintaining system dependencies and security.

## Current System Architecture

### User Roles
The system supports the following user roles:
- **Super Admin** - System-wide administration
- **Jerid School Admin** - Multi-establishment management
- **Admin** - Establishment-level administration
- **Teacher** - Teaching and class management
- **Student** - Learning and academic activities
- **Parent** - Child monitoring and communication
- **B2C Client** - External client access

### Available Services

#### 1. Core Infrastructure Services (Always Required)
These services are fundamental and cannot be disabled:

- **Authentication & Authorization** (`AuthModule`)
  - JWT token management
  - Role-based access control
  - User session management
  - **Dependencies**: None (Core system requirement)

- **User Management** (`UserModule`, `UserControllerModule`)
  - User profile management
  - Account settings
  - Basic user operations
  - **Dependencies**: Authentication

- **Establishment Management** (`EtablissementModule`)
  - School/institution management
  - Multi-tenancy support
  - **Dependencies**: User Management

- **Database Core** (`DatabaseModule`)
  - Data persistence layer
  - **Dependencies**: None (Core system requirement)

- **Health Monitoring** (`HealthModule`)
  - System health checks
  - **Dependencies**: None (Core system requirement)

#### 2. Academic Management Services

- **Grade Management** (`GradeModule`)
  - Academic grade levels
  - Grade structure management
  - **Dependencies**: Establishment Management
  - **Required for**: Class Management, Student Management

- **Subject Management** (`SubjectModule`)
  - Academic subjects
  - Subject-teacher assignments
  - **Dependencies**: Establishment Management
  - **Required for**: Timetable, Teacher Management

- **Class Management** (`ClassModule`)
  - Class creation and management
  - Student-class assignments
  - **Dependencies**: Grade Management, Establishment Management
  - **Required for**: Student Management, Timetable

- **Classroom Management** (`ClassroomModule`)
  - Physical classroom management
  - Room assignments
  - **Dependencies**: Establishment Management
  - **Required for**: Timetable

#### 3. User Management Services

- **Student Management** (`StudentModule`)
  - Student profiles and enrollment
  - Academic records
  - **Dependencies**: Class Management, User Management
  - **Required for**: Attendance, Parent Management, Timetable

- **Teacher Management** (`TeacherModule`)
  - Teacher profiles and assignments
  - Subject specializations
  - **Dependencies**: Subject Management, User Management
  - **Required for**: Timetable, Attendance

- **Parent Management** (`ParentModule`)
  - Parent profiles and child relationships
  - Communication preferences
  - **Dependencies**: Student Management, User Management
  - **Required for**: Notifications, Chat (parent-teacher)

- **Admin Management** (`AdminModule`)
  - Administrative user management
  - **Dependencies**: User Management

- **Super Admin Management** (`SuperAdminModule`)
  - System administrator management
  - **Dependencies**: User Management

- **B2C Client Management** (`B2CClientModule`)
  - External client management
  - **Dependencies**: User Management

#### 4. Academic Operations Services

- **Timetable Management** (`TimetableModule`, `SessionSchedulerModule`)
  - Schedule creation and management
  - Session generation and tracking
  - **Dependencies**: Teacher Management, Student Management, Subject Management, Classroom Management
  - **Required for**: Attendance, Current Session Detection

- **Attendance System** (`AttendanceModule`)
  - Student attendance tracking
  - Attendance reporting
  - **Dependencies**: Timetable Management, Student Management, Teacher Management
  - **Required for**: Parent Notifications, Academic Reports

#### 5. Communication & Collaboration Services

- **Chat System** (`ChatModule`)
  - Real-time messaging
  - File sharing capabilities
  - **Dependencies**: User Management
  - **Optional for**: All user types (can be disabled per user)

- **Notification System** (`NotificationModule`)
  - System notifications
  - Alert management
  - **Dependencies**: User Management
  - **Required for**: Attendance alerts, System updates

#### 6. Learning & Assessment Services

- **Flashcards System** (`FlashcardsModule`)
  - Digital flashcard creation
  - Study materials management
  - **Dependencies**: User Management, AI Module (optional)
  - **Optional for**: Students, Teachers

- **Notes System** (`NotesModule`)
  - Note-taking and organization
  - **Dependencies**: User Management
  - **Optional for**: Students, Teachers

- **AI Integration** (`AIModule`)
  - AI-powered features
  - Content generation assistance
  - **Dependencies**: Configuration Module
  - **Optional for**: All user types

#### 7. Administrative & Reporting Services

- **Dashboard System** (`DashboardModule`, `DashboardCoreModule`, `ActivityLoggerModule`)
  - Analytics and reporting
  - Activity tracking
  - **Dependencies**: User Management
  - **Required for**: Admins, Optional for others

- **Card Management** (`CardModule`, `CardTemplateModule`)
  - ID card generation
  - Card template management
  - **Dependencies**: Establishment Management
  - **Optional for**: All user types

#### 8. Support Services

- **Email Integration** (`ResendModule`)
  - Email notifications
  - Communication services
  - **Dependencies**: Configuration
  - **Required for**: User registration, Password reset, Notifications

- **Configuration Management** (`ConfigModule`)
  - System configuration
  - **Dependencies**: None
  - **Required for**: System operation

## Service Management Panel Design

### Panel Structure

```
Service Management Panel
├── User Selection
│   ├── Individual User Selection
│   ├── Role-based Group Selection
│   └── Establishment-based Selection
├── Service Categories
│   ├── Core Services (Non-configurable)
│   ├── Academic Management
│   ├── User Management
│   ├── Academic Operations
│   ├── Communication & Collaboration
│   ├── Learning & Assessment
│   └── Administrative & Reporting
└── Dependency Management
    ├── Automatic Dependency Resolution
    ├── Warning System
    └── Conflict Prevention
```

### User Interface Components

#### 1. User Selection Panel
```typescript
interface UserSelectionPanel {
  selectionType: 'individual' | 'role' | 'establishment';
  selectedUsers?: string[];
  selectedRole?: Role;
  selectedEstablishment?: string;
  bulkOperations: boolean;
}
```

#### 2. Service Configuration Panel
```typescript
interface ServiceConfig {
  serviceId: string;
  serviceName: string;
  category: ServiceCategory;
  isCore: boolean;
  isEnabled: boolean;
  dependencies: string[];
  requiredBy: string[];
  userRoleCompatibility: Role[];
  description: string;
  features: ServiceFeature[];
}

interface ServiceFeature {
  featureId: string;
  featureName: string;
  isEnabled: boolean;
  description: string;
}
```

#### 3. Dependency Visualization
```typescript
interface DependencyGraph {
  nodes: ServiceNode[];
  edges: DependencyEdge[];
  warnings: DependencyWarning[];
}

interface ServiceNode {
  serviceId: string;
  status: 'enabled' | 'disabled' | 'required' | 'warning';
  position: { x: number; y: number };
}

interface DependencyEdge {
  from: string;
  to: string;
  type: 'required' | 'optional' | 'conflicts';
}
```

## Service Dependencies Matrix

### Critical Dependencies (Cannot be disabled if dependent service is enabled)

| Service | Required Dependencies |
|---------|----------------------|
| Student Management | Class Management, User Management |
| Teacher Management | Subject Management, User Management |
| Parent Management | Student Management, User Management |
| Attendance System | Timetable Management, Student Management, Teacher Management |
| Timetable Management | Teacher Management, Student Management, Subject Management, Classroom Management |
| Class Management | Grade Management, Establishment Management |
| Chat System | User Management |
| Dashboard System | User Management |
| Flashcards System | User Management |
| Notes System | User Management |

### Optional Dependencies (Enhanced functionality if available)

| Service | Optional Dependencies | Enhanced Features |
|---------|----------------------|-------------------|
| Flashcards System | AI Module | AI-generated content |
| Dashboard System | Activity Logger | Detailed analytics |
| Notification System | Email Integration | Email notifications |
| Chat System | File Upload | File sharing |

## Implementation Strategy

### 1. Database Schema

```sql
-- Service configurations table
CREATE TABLE user_service_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES "user"(id),
    service_id VARCHAR(100) NOT NULL,
    is_enabled BOOLEAN DEFAULT true,
    features JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES "user"(id),
    updated_by UUID REFERENCES "user"(id),
    UNIQUE(user_id, service_id)
);

-- Service definitions table
CREATE TABLE service_definitions (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    is_core BOOLEAN DEFAULT false,
    dependencies TEXT[] DEFAULT '{}',
    compatible_roles TEXT[] DEFAULT '{}',
    description TEXT,
    features JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Role-based service templates
CREATE TABLE role_service_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role VARCHAR(50) NOT NULL,
    service_id VARCHAR(100) NOT NULL REFERENCES service_definitions(id),
    is_enabled_by_default BOOLEAN DEFAULT true,
    features JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(role, service_id)
);
```

### 2. Service Registry

```typescript
@Injectable()
export class ServiceRegistry {
  private services: Map<string, ServiceDefinition> = new Map();

  constructor() {
    this.initializeServices();
  }

  private initializeServices() {
    // Core Services (Always enabled)
    this.registerService({
      id: 'auth',
      name: 'Authentication & Authorization',
      category: 'core',
      isCore: true,
      dependencies: [],
      compatibleRoles: Object.values(Role),
      description: 'User authentication and authorization system'
    });

    // Academic Management Services
    this.registerService({
      id: 'student-management',
      name: 'Student Management',
      category: 'academic-management',
      isCore: false,
      dependencies: ['user-management', 'class-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER],
      description: 'Student profile and enrollment management'
    });

    this.registerService({
      id: 'timetable',
      name: 'Timetable Management',
      category: 'academic-operations',
      isCore: false,
      dependencies: ['teacher-management', 'student-management', 'subject-management', 'classroom-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER],
      description: 'Schedule creation and session management'
    });

    this.registerService({
      id: 'attendance',
      name: 'Attendance System',
      category: 'academic-operations',
      isCore: false,
      dependencies: ['timetable', 'student-management', 'teacher-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT],
      description: 'Student attendance tracking and reporting'
    });

    // Communication Services
    this.registerService({
      id: 'chat',
      name: 'Chat System',
      category: 'communication',
      isCore: false,
      dependencies: ['user-management'],
      compatibleRoles: Object.values(Role),
      description: 'Real-time messaging and file sharing',
      features: [
        { id: 'file-upload', name: 'File Upload', description: 'Share files in chat' },
        { id: 'group-chat', name: 'Group Chat', description: 'Multi-user conversations' }
      ]
    });

    // Learning Services
    this.registerService({
      id: 'flashcards',
      name: 'Flashcards System',
      category: 'learning',
      isCore: false,
      dependencies: ['user-management'],
      optionalDependencies: ['ai'],
      compatibleRoles: [Role.STUDENT, Role.TEACHER],
      description: 'Digital flashcard creation and study tools'
    });

    this.registerService({
      id: 'notes',
      name: 'Notes System',
      category: 'learning',
      isCore: false,
      dependencies: ['user-management'],
      compatibleRoles: [Role.STUDENT, Role.TEACHER],
      description: 'Note-taking and organization system'
    });

    // Administrative Services
    this.registerService({
      id: 'dashboard',
      name: 'Dashboard & Analytics',
      category: 'administrative',
      isCore: false,
      dependencies: ['user-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER],
      description: 'Analytics dashboard and reporting tools'
    });
  }

  registerService(definition: ServiceDefinition) {
    this.services.set(definition.id, definition);
  }

  getService(id: string): ServiceDefinition | undefined {
    return this.services.get(id);
  }

  getAllServices(): ServiceDefinition[] {
    return Array.from(this.services.values());
  }

  getServicesByCategory(category: string): ServiceDefinition[] {
    return Array.from(this.services.values())
      .filter(service => service.category === category);
  }

  validateDependencies(serviceId: string, enabledServices: string[]): ValidationResult {
    const service = this.getService(serviceId);
    if (!service) {
      return { isValid: false, errors: [`Service ${serviceId} not found`] };
    }

    const missingDependencies = service.dependencies.filter(
      dep => !enabledServices.includes(dep)
    );

    if (missingDependencies.length > 0) {
      return {
        isValid: false,
        errors: [`Missing required dependencies: ${missingDependencies.join(', ')}`]
      };
    }

    return { isValid: true, errors: [] };
  }
}
```

### 3. Service Configuration Service

```typescript
@Injectable()
export class ServiceConfigurationService {
  constructor(
    @InjectRepository(UserServiceConfig)
    private userServiceConfigRepository: Repository<UserServiceConfig>,
    private serviceRegistry: ServiceRegistry,
  ) {}

  async getUserServiceConfig(userId: string): Promise<UserServiceConfiguration> {
    const configs = await this.userServiceConfigRepository.find({
      where: { userId }
    });

    const allServices = this.serviceRegistry.getAllServices();
    const userConfig: UserServiceConfiguration = {
      userId,
      services: {}
    };

    for (const service of allServices) {
      const config = configs.find(c => c.serviceId === service.id);
      userConfig.services[service.id] = {
        isEnabled: config?.isEnabled ?? this.getDefaultEnabledState(service, userId),
        features: config?.features ?? {}
      };
    }

    return userConfig;
  }

  async updateUserServiceConfig(
    userId: string,
    serviceId: string,
    config: Partial<ServiceConfig>
  ): Promise<void> {
    // Validate dependencies
    if (config.isEnabled) {
      const currentConfig = await this.getUserServiceConfig(userId);
      const enabledServices = Object.keys(currentConfig.services)
        .filter(id => currentConfig.services[id].isEnabled);
      
      const validation = this.serviceRegistry.validateDependencies(serviceId, enabledServices);
      if (!validation.isValid) {
        throw new BadRequestException(`Cannot enable service: ${validation.errors.join(', ')}`);
      }
    }

    // Check if disabling this service would break other enabled services
    if (config.isEnabled === false) {
      const dependentServices = await this.findDependentServices(userId, serviceId);
      if (dependentServices.length > 0) {
        throw new BadRequestException(
          `Cannot disable service. Required by: ${dependentServices.join(', ')}`
        );
      }
    }

    await this.userServiceConfigRepository.upsert({
      userId,
      serviceId,
      ...config,
      updatedAt: new Date()
    }, ['userId', 'serviceId']);
  }

  private async findDependentServices(userId: string, serviceId: string): Promise<string[]> {
    const userConfig = await this.getUserServiceConfig(userId);
    const allServices = this.serviceRegistry.getAllServices();
    
    return allServices
      .filter(service => 
        service.dependencies.includes(serviceId) && 
        userConfig.services[service.id]?.isEnabled
      )
      .map(service => service.name);
  }

  private getDefaultEnabledState(service: ServiceDefinition, userId: string): boolean {
    // Core services are always enabled
    if (service.isCore) return true;
    
    // Get user role and check role-based defaults
    // This would need to be implemented based on your user role system
    return true; // Default to enabled for now
  }
}
```

### 4. Service Guard Decorator

```typescript
@Injectable()
export class ServiceGuard implements CanActivate {
  constructor(
    private serviceConfigService: ServiceConfigurationService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredService = this.reflector.get<string>('service', context.getHandler());
    if (!requiredService) {
      return true; // No service requirement
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return false;
    }

    const userConfig = await this.serviceConfigService.getUserServiceConfig(user.id);
    return userConfig.services[requiredService]?.isEnabled ?? false;
  }
}

// Decorator for protecting endpoints
export const RequireService = (serviceId: string) => SetMetadata('service', serviceId);

// Usage example:
@Controller('timetable')
export class TimetableController {
  @Get()
  @RequireService('timetable')
  async getTimetable() {
    // This endpoint requires the timetable service to be enabled for the user
  }
}
```

## Frontend Implementation

### 1. Service Management Panel Component

```typescript
interface ServiceManagementPanelProps {
  userId?: string;
  role?: Role;
  establishmentId?: string;
}

export const ServiceManagementPanel: React.FC<ServiceManagementPanelProps> = ({
  userId,
  role,
  establishmentId
}) => {
  const [selectedUser, setSelectedUser] = useState<string | null>(userId || null);
  const [services, setServices] = useState<ServiceDefinition[]>([]);
  const [userConfig, setUserConfig] = useState<UserServiceConfiguration | null>(null);
  const [dependencyGraph, setDependencyGraph] = useState<DependencyGraph | null>(null);

  // Component implementation
  return (
    <div className="service-management-panel">
      <UserSelector 
        onUserSelect={setSelectedUser}
        role={role}
        establishmentId={establishmentId}
      />
      
      {selectedUser && (
        <>
          <ServiceGrid 
            services={services}
            userConfig={userConfig}
            onServiceToggle={handleServiceToggle}
          />
          
          <DependencyVisualization 
            graph={dependencyGraph}
          />
        </>
      )}
    </div>
  );
};
```

### 2. Service Configuration API

```typescript
// API endpoints for service management
@Controller('admin/services')
@UseGuards(JwtAuthGuard, RoleGuard)
@Roles(Role.ADMIN, Role.SUPER_ADMIN)
export class ServiceManagementController {
  constructor(
    private serviceConfigService: ServiceConfigurationService,
    private serviceRegistry: ServiceRegistry,
  ) {}

  @Get('definitions')
  async getServiceDefinitions(): Promise<ServiceDefinition[]> {
    return this.serviceRegistry.getAllServices();
  }

  @Get('user/:userId/config')
  async getUserServiceConfig(@Param('userId') userId: string): Promise<UserServiceConfiguration> {
    return this.serviceConfigService.getUserServiceConfig(userId);
  }

  @Patch('user/:userId/service/:serviceId')
  async updateUserServiceConfig(
    @Param('userId') userId: string,
    @Param('serviceId') serviceId: string,
    @Body() config: Partial<ServiceConfig>
  ): Promise<void> {
    return this.serviceConfigService.updateUserServiceConfig(userId, serviceId, config);
  }

  @Post('user/:userId/bulk-update')
  async bulkUpdateUserServices(
    @Param('userId') userId: string,
    @Body() updates: Record<string, Partial<ServiceConfig>>
  ): Promise<void> {
    for (const [serviceId, config] of Object.entries(updates)) {
      await this.serviceConfigService.updateUserServiceConfig(userId, serviceId, config);
    }
  }

  @Get('role/:role/template')
  async getRoleServiceTemplate(@Param('role') role: Role): Promise<RoleServiceTemplate> {
    // Implementation for role-based service templates
  }

  @Post('dependency-check')
  async checkDependencies(@Body() request: DependencyCheckRequest): Promise<DependencyCheckResult> {
    // Implementation for dependency validation
  }
}
```

## Security Considerations

### 1. Access Control
- Only Super Admins and Admins can modify service configurations
- Users can view their own service status (read-only)
- Establishment-level isolation for multi-tenant security

### 2. Dependency Validation
- Server-side validation of all dependency requirements
- Automatic rollback if dependency conflicts are detected
- Warning system for potential issues

### 3. Audit Trail
- Log all service configuration changes
- Track who made changes and when
- Maintain history for compliance and debugging

## Usage Examples

### Example 1: Basic Student Configuration
```typescript
// Enable core academic services for a student
const studentServices = {
  'timetable': { isEnabled: true },
  'attendance': { isEnabled: true },
  'notes': { isEnabled: true },
  'flashcards': { isEnabled: true },
  'chat': { 
    isEnabled: true,
    features: { 'file-upload': false, 'group-chat': true }
  },
  'dashboard': { isEnabled: false } // Not needed for students
};
```

### Example 2: Teacher with Limited Features
```typescript
// Teacher who only needs timetable generation, no attendance tracking
const teacherServices = {
  'timetable': { isEnabled: true },
  'attendance': { isEnabled: false }, // This teacher doesn't take attendance
  'chat': { isEnabled: true },
  'dashboard': { isEnabled: true },
  'flashcards': { isEnabled: true },
  'notes': { isEnabled: true }
};
```

### Example 3: Parent with Monitoring Only
```typescript
// Parent who can only view their child's information
const parentServices = {
  'attendance': { isEnabled: true }, // View only
  'timetable': { isEnabled: true }, // View child's schedule
  'chat': { 
    isEnabled: true,
    features: { 'file-upload': false, 'group-chat': false } // Limited chat
  },
  'dashboard': { isEnabled: false },
  'notes': { isEnabled: false },
  'flashcards': { isEnabled: false }
};
```

## Migration Strategy

### Phase 1: Infrastructure Setup
1. Create database tables for service configurations
2. Implement service registry and configuration service
3. Add service guards and decorators

### Phase 2: Default Configurations
1. Define default service configurations for each role
2. Migrate existing users to new service configuration system
3. Implement backward compatibility

### Phase 3: Admin Interface
1. Build service management panel UI
2. Implement dependency visualization
3. Add bulk operations and templates

### Phase 4: Advanced Features
1. Add service usage analytics
2. Implement automatic service recommendations
3. Add service marketplace for custom modules

## Conclusion

This service management panel provides a comprehensive solution for managing user access to different system features while maintaining security and system integrity. The dependency management system ensures that users cannot accidentally disable critical services, while the flexible configuration options allow for customized user experiences based on specific needs and roles.

The implementation follows NestJS best practices and integrates seamlessly with the existing authentication and authorization system. The modular design allows for easy extension and customization as new services are added to the system.