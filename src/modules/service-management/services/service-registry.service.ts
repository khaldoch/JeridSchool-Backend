import { Injectable } from '@nestjs/common';
import { Role } from '../../../auth/enums/role.enum';
import { ServiceDefinition, ValidationResult, ServiceFeature } from '../interfaces/service.interface';

@Injectable()
export class ServiceRegistry {
  private services: Map<string, ServiceDefinition> = new Map();

  constructor() {
    this.initializeServices();
  }

  private initializeServices() {
    // Core Infrastructure Services (Always Required)
    this.registerService({
      id: 'auth',
      name: 'Authentication & Authorization',
      category: 'core',
      isCore: true,
      dependencies: [],
      compatibleRoles: Object.values(Role),
      description: 'JWT token management, role-based access control, user session management'
    });

    this.registerService({
      id: 'user-management',
      name: 'User Management',
      category: 'core',
      isCore: true,
      dependencies: ['auth'],
      compatibleRoles: Object.values(Role),
      description: 'User profile management, account settings, basic user operations'
    });

    this.registerService({
      id: 'establishment-management',
      name: 'Establishment Management',
      category: 'core',
      isCore: true,
      dependencies: ['user-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'School/institution management, multi-tenancy support'
    });

    this.registerService({
      id: 'database-core',
      name: 'Database Core',
      category: 'core',
      isCore: true,
      dependencies: [],
      compatibleRoles: Object.values(Role),
      description: 'Data persistence layer'
    });

    this.registerService({
      id: 'health-monitoring',
      name: 'Health Monitoring',
      category: 'core',
      isCore: true,
      dependencies: [],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'System health checks'
    });

    // Academic Management Services
    this.registerService({
      id: 'grade-management',
      name: 'Grade Management',
      category: 'academic-management',
      isCore: false,
      dependencies: ['establishment-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'Academic grade levels, grade structure management'
    });

    this.registerService({
      id: 'subject-management',
      name: 'Subject Management',
      category: 'academic-management',
      isCore: false,
      dependencies: ['establishment-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.JERID_SCHOOL_ADMIN],
      description: 'Academic subjects, subject-teacher assignments'
    });

    this.registerService({
      id: 'class-management',
      name: 'Class Management',
      category: 'academic-management',
      isCore: false,
      dependencies: ['grade-management', 'establishment-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.JERID_SCHOOL_ADMIN],
      description: 'Class creation and management, student-class assignments'
    });

    this.registerService({
      id: 'classroom-management',
      name: 'Classroom Management',
      category: 'academic-management',
      isCore: false,
      dependencies: ['establishment-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'Physical classroom management, room assignments'
    });

    // User Management Services
    this.registerService({
      id: 'student-management',
      name: 'Student Management',
      category: 'user-management',
      isCore: false,
      dependencies: ['class-management', 'user-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.JERID_SCHOOL_ADMIN],
      description: 'Student profiles and enrollment, academic records'
    });

    this.registerService({
      id: 'teacher-management',
      name: 'Teacher Management',
      category: 'user-management',
      isCore: false,
      dependencies: ['subject-management', 'user-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'Teacher profiles and assignments, subject specializations'
    });

    this.registerService({
      id: 'parent-management',
      name: 'Parent Management',
      category: 'user-management',
      isCore: false,
      dependencies: ['student-management', 'user-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'Parent profiles and child relationships, communication preferences'
    });

    this.registerService({
      id: 'admin-management',
      name: 'Admin Management',
      category: 'user-management',
      isCore: false,
      dependencies: ['user-management'],
      compatibleRoles: [Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'Administrative user management'
    });

    this.registerService({
      id: 'super-admin-management',
      name: 'Super Admin Management',
      category: 'user-management',
      isCore: false,
      dependencies: ['user-management'],
      compatibleRoles: [Role.JERID_SCHOOL_ADMIN],
      description: 'System administrator management'
    });

    this.registerService({
      id: 'b2c-client-management',
      name: 'B2C Client Management',
      category: 'user-management',
      isCore: false,
      dependencies: ['user-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'External client management'
    });

    // Academic Operations Services
    this.registerService({
      id: 'timetable',
      name: 'Timetable Management',
      category: 'academic-operations',
      isCore: false,
      dependencies: ['teacher-management', 'student-management', 'subject-management', 'classroom-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.JERID_SCHOOL_ADMIN],
      description: 'Schedule creation and management, session generation and tracking'
    });

    this.registerService({
      id: 'attendance',
      name: 'Attendance System',
      category: 'academic-operations',
      isCore: false,
      dependencies: ['timetable', 'student-management', 'teacher-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.PARENT, Role.JERID_SCHOOL_ADMIN],
      description: 'Student attendance tracking, attendance reporting'
    });

    // Communication & Collaboration Services
    this.registerService({
      id: 'chat',
      name: 'Chat System',
      category: 'communication',
      isCore: false,
      dependencies: ['user-management'],
      compatibleRoles: Object.values(Role),
      description: 'Real-time messaging and file sharing capabilities',
      features: [
        { id: 'file-upload', name: 'File Upload', description: 'Share files in chat', isEnabledByDefault: true },
        { id: 'group-chat', name: 'Group Chat', description: 'Multi-user conversations', isEnabledByDefault: true },
        { id: 'voice-messages', name: 'Voice Messages', description: 'Send voice recordings', isEnabledByDefault: false }
      ]
    });

    this.registerService({
      id: 'notification',
      name: 'Notification System',
      category: 'communication',
      isCore: false,
      dependencies: ['user-management'],
      optionalDependencies: ['email-integration'],
      compatibleRoles: Object.values(Role),
      description: 'System notifications, alert management'
    });

    // Learning & Assessment Services
    this.registerService({
      id: 'flashcards',
      name: 'Flashcards System',
      category: 'learning',
      isCore: false,
      dependencies: ['user-management'],
      optionalDependencies: ['ai'],
      compatibleRoles: [Role.STUDENT, Role.TEACHER],
      description: 'Digital flashcard creation, study materials management',
      features: [
        { id: 'ai-generation', name: 'AI Generation', description: 'AI-generated flashcards', isEnabledByDefault: false },
        { id: 'shared-decks', name: 'Shared Decks', description: 'Share flashcard decks with others', isEnabledByDefault: true }
      ]
    });

    this.registerService({
      id: 'notes',
      name: 'Notes System',
      category: 'learning',
      isCore: false,
      dependencies: ['user-management'],
      compatibleRoles: [Role.STUDENT, Role.TEACHER],
      description: 'Note-taking and organization',
      features: [
        { id: 'rich-text', name: 'Rich Text Editor', description: 'Advanced text formatting', isEnabledByDefault: true },
        { id: 'file-attachments', name: 'File Attachments', description: 'Attach files to notes', isEnabledByDefault: true },
        { id: 'shared-notes', name: 'Shared Notes', description: 'Share notes with others', isEnabledByDefault: false }
      ]
    });

    this.registerService({
      id: 'ai',
      name: 'AI Integration',
      category: 'learning',
      isCore: false,
      dependencies: [],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.STUDENT, Role.JERID_SCHOOL_ADMIN],
      description: 'AI-powered features, content generation assistance'
    });

    // Administrative & Reporting Services
    this.registerService({
      id: 'dashboard',
      name: 'Dashboard & Analytics',
      category: 'administrative',
      isCore: false,
      dependencies: ['user-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.JERID_SCHOOL_ADMIN],
      description: 'Analytics and reporting, activity tracking',
      features: [
        { id: 'advanced-analytics', name: 'Advanced Analytics', description: 'Detailed performance metrics', isEnabledByDefault: true },
        { id: 'custom-reports', name: 'Custom Reports', description: 'Create custom reports', isEnabledByDefault: false },
        { id: 'real-time-data', name: 'Real-time Data', description: 'Live data updates', isEnabledByDefault: true }
      ]
    });

    this.registerService({
      id: 'card-management',
      name: 'Card Management',
      category: 'administrative',
      isCore: false,
      dependencies: ['establishment-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'ID card generation'
    });

    this.registerService({
      id: 'card-template',
      name: 'Card Template Management',
      category: 'administrative',
      isCore: false,
      dependencies: ['establishment-management'],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'Card template management'
    });

    // Support Services
    this.registerService({
      id: 'email-integration',
      name: 'Email Integration',
      category: 'support',
      isCore: false,
      dependencies: [],
      compatibleRoles: Object.values(Role),
      description: 'Email notifications, communication services'
    });

    this.registerService({
      id: 'config-management',
      name: 'Configuration Management',
      category: 'support',
      isCore: false,
      dependencies: [],
      compatibleRoles: [Role.ADMIN, Role.SUPER_ADMIN, Role.JERID_SCHOOL_ADMIN],
      description: 'System configuration'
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

  getServicesByRole(role: Role): ServiceDefinition[] {
    return Array.from(this.services.values())
      .filter(service => service.compatibleRoles.includes(role));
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

  findDependentServices(serviceId: string): ServiceDefinition[] {
    return Array.from(this.services.values())
      .filter(service => service.dependencies.includes(serviceId));
  }

  findOptionalDependentServices(serviceId: string): ServiceDefinition[] {
    return Array.from(this.services.values())
      .filter(service => service.optionalDependencies?.includes(serviceId));
  }

  getCoreServices(): ServiceDefinition[] {
    return Array.from(this.services.values())
      .filter(service => service.isCore);
  }

  getOptionalServices(): ServiceDefinition[] {
    return Array.from(this.services.values())
      .filter(service => !service.isCore);
  }

  buildDependencyGraph(enabledServices: string[]): { nodes: any[], edges: any[] } {
    const nodes = Array.from(this.services.values()).map(service => ({
      id: service.id,
      label: service.name,
      isEnabled: enabledServices.includes(service.id),
      isCore: service.isCore,
      category: service.category
    }));

    const edges: any[] = [];
    
    for (const service of this.services.values()) {
      for (const dep of service.dependencies) {
        edges.push({
          from: dep,
          to: service.id,
          type: 'required'
        });
      }
      
      for (const optDep of (service.optionalDependencies || [])) {
        edges.push({
          from: optDep,
          to: service.id,
          type: 'optional'
        });
      }
    }

    return { nodes, edges };
  }
}