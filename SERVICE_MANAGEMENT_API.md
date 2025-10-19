# Service Management API Documentation

## Overview

The Service Management API allows **Jerid School Admins** to manage services for their clients (SuperAdmins of establishments). This system provides granular control over which features and services are available to different users based on their roles and specific requirements.

## Authentication

All endpoints require JWT authentication with appropriate role permissions:

- **Bearer Token**: Include in Authorization header as `Bearer <token>`
- **Required Roles**: 
  - `Jerid_School_Admin`: Full access to all service management features
  - `SuperAdmin`: Can manage services for their establishment users
  - `Admin`: Limited access to view and manage basic services

## Base URL

```
/service-management
```

## Endpoints

### 1. Service Definitions

#### Get All Service Definitions

```http
GET /service-management/definitions
```

**Description**: Retrieve all available service definitions in the system.

**Required Roles**: `Jerid_School_Admin`, `SuperAdmin`, `Admin`

**Response**:
```json
{
  "services": [
    {
      "id": "chat",
      "name": "Chat System",
      "category": "communication",
      "isCore": false,
      "dependencies": ["user-management"],
      "optionalDependencies": [],
      "compatibleRoles": ["Admin", "SuperAdmin", "Teacher", "Student", "Parent", "Jerid_School_Admin", "B2C_Client"],
      "description": "Real-time messaging and file sharing capabilities",
      "features": [
        {
          "id": "file-upload",
          "name": "File Upload",
          "description": "Share files in chat",
          "isEnabledByDefault": true
        },
        {
          "id": "group-chat",
          "name": "Group Chat",
          "description": "Multi-user conversations",
          "isEnabledByDefault": true
        }
      ]
    }
  ]
}
```

#### Get Service Definitions by Role

```http
GET /service-management/definitions/role/{role}
```

**Parameters**:
- `role` (path): User role (Admin, SuperAdmin, Teacher, Student, Parent, Jerid_School_Admin, B2C_Client)

**Example**:
```http
GET /service-management/definitions/role/SuperAdmin
```

#### Get Service Definitions by Category

```http
GET /service-management/definitions/category/{category}
```

**Parameters**:
- `category` (path): Service category (core, academic-management, user-management, academic-operations, communication, learning, administrative, support)

**Example**:
```http
GET /service-management/definitions/category/communication
```

### 2. User Service Configuration

#### Get User Service Configuration

```http
GET /service-management/user/{userId}/config
```

**Parameters**:
- `userId` (path): Target user's UUID

**Required Roles**: `Jerid_School_Admin`, `SuperAdmin`, `Admin`

**Response**:
```json
{
  "userId": "123e4567-e89b-12d3-a456-426614174000",
  "services": {
    "chat": {
      "isEnabled": true,
      "features": {
        "file-upload": true,
        "group-chat": false
      }
    },
    "timetable": {
      "isEnabled": true,
      "features": {}
    }
  }
}
```

#### Get Current User's Configuration

```http
GET /service-management/my-config
```

**Description**: Get service configuration for the authenticated user.

**Response**: Same format as above

#### Update Service Configuration for User

```http
PATCH /service-management/user/{userId}/service/{serviceId}
```

**Parameters**:
- `userId` (path): Target user's UUID
- `serviceId` (path): Service identifier (e.g., "chat", "timetable")

**Request Body**:
```json
{
  "isEnabled": true,
  "features": {
    "file-upload": true,
    "group-chat": false
  }
}
```

**Response**:
```json
{
  "success": true,
  "message": "Service chat configuration updated successfully"
}
```

#### Bulk Update User Services

```http
POST /service-management/user/{userId}/bulk-update
```

**Parameters**:
- `userId` (path): Target user's UUID

**Request Body**:
```json
{
  "services": {
    "chat": {
      "isEnabled": true,
      "features": {
        "file-upload": true,
        "group-chat": false
      }
    },
    "timetable": {
      "isEnabled": false
    },
    "attendance": {
      "isEnabled": true,
      "features": {}
    }
  }
}
```

**Response**:
```json
{
  "success": true,
  "message": "Successfully updated 3 service configurations",
  "updatedServices": 3
}
```

### 3. Dependency Management

#### Check Service Dependencies

```http
POST /service-management/dependency-check
```

**Description**: Check if a service can be enabled/disabled without breaking dependencies.

**Request Body**:
```json
{
  "userId": "123e4567-e89b-12d3-a456-426614174000",
  "serviceId": "attendance",
  "action": "disable"
}
```

**Response**:
```json
{
  "canPerform": false,
  "affectedServices": ["Dashboard & Analytics"],
  "warnings": [
    "Will reduce functionality for: Dashboard & Analytics"
  ],
  "errors": [
    "Required by enabled services: Dashboard & Analytics"
  ]
}
```

#### Get Dependency Graph

```http
GET /service-management/dependency-graph/{userId}
```

**Parameters**:
- `userId` (path): Target user's UUID

**Response**:
```json
{
  "nodes": [
    {
      "id": "chat",
      "label": "Chat System",
      "isEnabled": true,
      "isCore": false,
      "category": "communication"
    },
    {
      "id": "user-management",
      "label": "User Management",
      "isEnabled": true,
      "isCore": true,
      "category": "core"
    }
  ],
  "edges": [
    {
      "from": "user-management",
      "to": "chat",
      "type": "required"
    }
  ]
}
```

### 4. Service Initialization

#### Initialize User Services

```http
POST /service-management/user/{userId}/initialize
```

**Description**: Initialize default services for a user based on their role.

**Parameters**:
- `userId` (path): Target user's UUID

**Response**:
```json
{
  "success": true,
  "message": "User services initialized successfully"
}
```

### 5. Utility Endpoints

#### Get Service Categories

```http
GET /service-management/categories
```

**Response**:
```json
{
  "categories": [
    "core",
    "academic-management",
    "user-management",
    "academic-operations",
    "communication",
    "learning",
    "administrative",
    "support"
  ]
}
```

#### Get Core Services

```http
GET /service-management/core-services
```

**Description**: Get all core services that cannot be disabled.

**Response**:
```json
{
  "services": [
    {
      "id": "auth",
      "name": "Authentication & Authorization",
      "category": "core",
      "isCore": true,
      "dependencies": [],
      "compatibleRoles": ["Admin", "SuperAdmin", "Teacher", "Student", "Parent", "Jerid_School_Admin", "B2C_Client"],
      "description": "JWT token management, role-based access control, user session management"
    }
  ]
}
```

## Service Categories

### Core Services (Always Enabled)
- **Authentication & Authorization** (`auth`)
- **User Management** (`user-management`)
- **Establishment Management** (`establishment-management`)
- **Database Core** (`database-core`)
- **Health Monitoring** (`health-monitoring`)

### Academic Management
- **Grade Management** (`grade-management`)
- **Subject Management** (`subject-management`)
- **Class Management** (`class-management`)
- **Classroom Management** (`classroom-management`)

### User Management
- **Student Management** (`student-management`)
- **Teacher Management** (`teacher-management`)
- **Parent Management** (`parent-management`)
- **Admin Management** (`admin-management`)
- **Super Admin Management** (`super-admin-management`)
- **B2C Client Management** (`b2c-client-management`)

### Academic Operations
- **Timetable Management** (`timetable`)
- **Attendance System** (`attendance`)

### Communication
- **Chat System** (`chat`)
- **Notification System** (`notification`)

### Learning & Assessment
- **Flashcards System** (`flashcards`)
- **Notes System** (`notes`)
- **AI Integration** (`ai`)

### Administrative
- **Dashboard & Analytics** (`dashboard`)
- **Card Management** (`card-management`)
- **Card Template Management** (`card-template`)

### Support Services
- **Email Integration** (`email-integration`)
- **Configuration Management** (`config-management`)

## Service Dependencies

### Critical Dependencies
Services cannot be enabled without their required dependencies:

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

### Optional Dependencies
These enhance functionality when available:

| Service | Optional Dependencies | Enhanced Features |
|---------|----------------------|-------------------|
| Flashcards System | AI Integration | AI-generated content |
| Dashboard System | Activity Logger | Detailed analytics |
| Notification System | Email Integration | Email notifications |

## Error Responses

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": "Cannot disable core service: Authentication & Authorization",
  "error": "Bad Request"
}
```

### 403 Forbidden
```json
{
  "statusCode": 403,
  "message": "Service chat is disabled for your account",
  "error": "Forbidden"
}
```

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "User with ID 123e4567-e89b-12d3-a456-426614174000 not found",
  "error": "Not Found"
}
```

## Usage Examples

### Example 1: Enable Chat for a SuperAdmin User

```javascript
// 1. First check dependencies
const dependencyCheck = await fetch('/service-management/dependency-check', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer <jwt-token>',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    userId: 'user-uuid',
    serviceId: 'chat',
    action: 'enable'
  })
});

// 2. If dependencies are satisfied, enable the service
if (dependencyCheck.canPerform) {
  const result = await fetch('/service-management/user/user-uuid/service/chat', {
    method: 'PATCH',
    headers: {
      'Authorization': 'Bearer <jwt-token>',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      isEnabled: true,
      features: {
        'file-upload': true,
        'group-chat': true,
        'voice-messages': false
      }
    })
  });
}
```

### Example 2: Bulk Configure Services for a New Teacher

```javascript
const teacherServices = {
  services: {
    'timetable': {
      isEnabled: true,
      features: {}
    },
    'attendance': {
      isEnabled: true,
      features: {}
    },
    'chat': {
      isEnabled: true,
      features: {
        'file-upload': true,
        'group-chat': true,
        'voice-messages': false
      }
    },
    'dashboard': {
      isEnabled: true,
      features: {
        'advanced-analytics': false,
        'custom-reports': false,
        'real-time-data': true
      }
    },
    'flashcards': {
      isEnabled: true,
      features: {
        'ai-generation': false,
        'shared-decks': true
      }
    },
    'notes': {
      isEnabled: true,
      features: {
        'rich-text': true,
        'file-attachments': true,
        'shared-notes': false
      }
    }
  }
};

const response = await fetch('/service-management/user/teacher-uuid/bulk-update', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer <jwt-token>',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(teacherServices)
});
```

### Example 3: Initialize Services for a New User

```javascript
// Initialize default services based on user's role
const response = await fetch('/service-management/user/new-user-uuid/initialize', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer <jwt-token>',
    'Content-Type': 'application/json'
  }
});
```

## Integration with Existing Controllers

To protect existing endpoints with service requirements, use the provided decorators:

```typescript
import { RequireService, RequireServiceWithFeatures } from './modules/service-management/decorators/require-service.decorator';
import { ServiceGuard } from './modules/service-management/guards/service.guard';

@Controller('chat')
@UseGuards(JwtAuthGuard, ServiceGuard)
export class ChatController {
  
  @Get()
  @RequireService('chat')
  async getChats() {
    // This endpoint requires the chat service to be enabled
  }

  @Post('upload')
  @RequireServiceWithFeatures('chat', ['file-upload'])
  async uploadFile() {
    // This endpoint requires chat service + file-upload feature
  }
}
```

## Frontend Implementation Notes

### Service Management Panel Components

1. **UserSelector Component**
   - Filter users by role, establishment
   - Search functionality
   - Bulk selection support

2. **ServiceGrid Component**
   - Categorized service display
   - Toggle switches for enable/disable
   - Feature configuration panels
   - Dependency indicators

3. **DependencyVisualization Component**
   - Interactive dependency graph
   - Visual warnings for conflicts
   - Dependency chain visualization

### Recommended State Management

```typescript
interface ServiceManagementState {
  selectedUser: User | null;
  serviceDefinitions: ServiceDefinition[];
  userConfig: UserServiceConfiguration | null;
  dependencyGraph: DependencyGraph | null;
  loading: boolean;
  errors: string[];
}
```

### Best Practices

1. **Always check dependencies** before enabling/disabling services
2. **Use bulk updates** when configuring multiple services
3. **Implement optimistic updates** with rollback for better UX
4. **Cache service definitions** as they rarely change
5. **Show clear warnings** for dependency conflicts
6. **Provide service descriptions** to help admins understand functionality

This API provides comprehensive service management capabilities while maintaining security and data integrity through proper dependency validation and role-based access control.