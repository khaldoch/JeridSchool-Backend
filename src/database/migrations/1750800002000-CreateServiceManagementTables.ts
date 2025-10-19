import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateServiceManagementTables1750800002000 implements MigrationInterface {
  name = 'CreateServiceManagementTables1750800002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create service_definitions table
    await queryRunner.query(`
      CREATE TABLE "service_definitions" (
        "id" VARCHAR(100) PRIMARY KEY,
        "name" VARCHAR(255) NOT NULL,
        "category" VARCHAR(100) NOT NULL,
        "is_core" BOOLEAN DEFAULT false,
        "dependencies" TEXT[] DEFAULT '{}',
        "optional_dependencies" TEXT[] DEFAULT '{}',
        "compatible_roles" TEXT[] DEFAULT '{}',
        "description" TEXT,
        "features" JSONB DEFAULT '{}',
        "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create user_service_configs table
    await queryRunner.query(`
      CREATE TABLE "user_service_configs" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL,
        "service_id" VARCHAR(100) NOT NULL,
        "is_enabled" BOOLEAN DEFAULT true,
        "features" JSONB DEFAULT '{}',
        "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "created_by" UUID,
        "updated_by" UUID,
        UNIQUE("user_id", "service_id")
      )
    `);

    // Create role_service_templates table
    await queryRunner.query(`
      CREATE TABLE "role_service_templates" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "role" VARCHAR(50) NOT NULL,
        "service_id" VARCHAR(100) NOT NULL,
        "is_enabled_by_default" BOOLEAN DEFAULT true,
        "features" JSONB DEFAULT '{}',
        "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE("role", "service_id")
      )
    `);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "user_service_configs" 
      ADD CONSTRAINT "FK_user_service_configs_user_id" 
      FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "user_service_configs" 
      ADD CONSTRAINT "FK_user_service_configs_service_id" 
      FOREIGN KEY ("service_id") REFERENCES "service_definitions"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "user_service_configs" 
      ADD CONSTRAINT "FK_user_service_configs_created_by" 
      FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE SET NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "user_service_configs" 
      ADD CONSTRAINT "FK_user_service_configs_updated_by" 
      FOREIGN KEY ("updated_by") REFERENCES "user"("id") ON DELETE SET NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "role_service_templates" 
      ADD CONSTRAINT "FK_role_service_templates_service_id" 
      FOREIGN KEY ("service_id") REFERENCES "service_definitions"("id") ON DELETE CASCADE
    `);

    // Insert default service definitions
    await queryRunner.query(`
      INSERT INTO "service_definitions" (
        "id", "name", "category", "is_core", "dependencies", "compatible_roles", "description"
      ) VALUES 
        ('auth', 'Authentication & Authorization', 'core', true, '{}', '{Admin,SuperAdmin,Teacher,Student,Parent,Jerid_School_Admin,B2C_Client}', 'User authentication and authorization system'),
        ('user-management', 'User Management', 'core', true, '{auth}', '{Admin,SuperAdmin,Teacher,Student,Parent,Jerid_School_Admin,B2C_Client}', 'User profile and account management'),
        ('establishment-management', 'Establishment Management', 'core', true, '{user-management}', '{Admin,SuperAdmin,Jerid_School_Admin}', 'School/institution management'),
        ('database-core', 'Database Core', 'core', true, '{}', '{Admin,SuperAdmin,Teacher,Student,Parent,Jerid_School_Admin,B2C_Client}', 'Data persistence layer'),
        ('health-monitoring', 'Health Monitoring', 'core', true, '{}', '{Admin,SuperAdmin,Jerid_School_Admin}', 'System health checks'),
        
        ('grade-management', 'Grade Management', 'academic-management', false, '{establishment-management}', '{Admin,SuperAdmin,Jerid_School_Admin}', 'Academic grade levels management'),
        ('subject-management', 'Subject Management', 'academic-management', false, '{establishment-management}', '{Admin,SuperAdmin,Teacher,Jerid_School_Admin}', 'Academic subjects management'),
        ('class-management', 'Class Management', 'academic-management', false, '{grade-management,establishment-management}', '{Admin,SuperAdmin,Teacher,Jerid_School_Admin}', 'Class creation and management'),
        ('classroom-management', 'Classroom Management', 'academic-management', false, '{establishment-management}', '{Admin,SuperAdmin,Jerid_School_Admin}', 'Physical classroom management'),
        
        ('student-management', 'Student Management', 'user-management', false, '{class-management,user-management}', '{Admin,SuperAdmin,Teacher,Jerid_School_Admin}', 'Student profile and enrollment management'),
        ('teacher-management', 'Teacher Management', 'user-management', false, '{subject-management,user-management}', '{Admin,SuperAdmin,Jerid_School_Admin}', 'Teacher profile and assignment management'),
        ('parent-management', 'Parent Management', 'user-management', false, '{student-management,user-management}', '{Admin,SuperAdmin,Jerid_School_Admin}', 'Parent profile and child relationship management'),
        ('admin-management', 'Admin Management', 'user-management', false, '{user-management}', '{SuperAdmin,Jerid_School_Admin}', 'Administrative user management'),
        ('super-admin-management', 'Super Admin Management', 'user-management', false, '{user-management}', '{Jerid_School_Admin}', 'System administrator management'),
        ('b2c-client-management', 'B2C Client Management', 'user-management', false, '{user-management}', '{Admin,SuperAdmin,Jerid_School_Admin}', 'External client management'),
        
        ('timetable', 'Timetable Management', 'academic-operations', false, '{teacher-management,student-management,subject-management,classroom-management}', '{Admin,SuperAdmin,Teacher,Jerid_School_Admin}', 'Schedule creation and session management'),
        ('attendance', 'Attendance System', 'academic-operations', false, '{timetable,student-management,teacher-management}', '{Admin,SuperAdmin,Teacher,Parent,Jerid_School_Admin}', 'Student attendance tracking and reporting'),
        
        ('chat', 'Chat System', 'communication', false, '{user-management}', '{Admin,SuperAdmin,Teacher,Student,Parent,Jerid_School_Admin,B2C_Client}', 'Real-time messaging and file sharing'),
        ('notification', 'Notification System', 'communication', false, '{user-management}', '{Admin,SuperAdmin,Teacher,Student,Parent,Jerid_School_Admin,B2C_Client}', 'System notifications and alerts'),
        
        ('flashcards', 'Flashcards System', 'learning', false, '{user-management}', '{Student,Teacher}', 'Digital flashcard creation and study tools'),
        ('notes', 'Notes System', 'learning', false, '{user-management}', '{Student,Teacher}', 'Note-taking and organization system'),
        ('ai', 'AI Integration', 'learning', false, '{}', '{Admin,SuperAdmin,Teacher,Student,Jerid_School_Admin}', 'AI-powered features and content generation'),
        
        ('dashboard', 'Dashboard & Analytics', 'administrative', false, '{user-management}', '{Admin,SuperAdmin,Teacher,Jerid_School_Admin}', 'Analytics dashboard and reporting tools'),
        ('card-management', 'Card Management', 'administrative', false, '{establishment-management}', '{Admin,SuperAdmin,Jerid_School_Admin}', 'ID card generation and management'),
        ('card-template', 'Card Template Management', 'administrative', false, '{establishment-management}', '{Admin,SuperAdmin,Jerid_School_Admin}', 'Card template design and management'),
        
        ('email-integration', 'Email Integration', 'support', false, '{}', '{Admin,SuperAdmin,Teacher,Student,Parent,Jerid_School_Admin,B2C_Client}', 'Email notifications and communication'),
        ('config-management', 'Configuration Management', 'support', false, '{}', '{Admin,SuperAdmin,Jerid_School_Admin}', 'System configuration management')
    `);

    // Insert default role-based service templates
    await queryRunner.query(`
      INSERT INTO "role_service_templates" ("role", "service_id", "is_enabled_by_default") VALUES 
        -- SuperAdmin gets everything
        ('SuperAdmin', 'auth', true),
        ('SuperAdmin', 'user-management', true),
        ('SuperAdmin', 'establishment-management', true),
        ('SuperAdmin', 'grade-management', true),
        ('SuperAdmin', 'subject-management', true),
        ('SuperAdmin', 'class-management', true),
        ('SuperAdmin', 'classroom-management', true),
        ('SuperAdmin', 'student-management', true),
        ('SuperAdmin', 'teacher-management', true),
        ('SuperAdmin', 'parent-management', true),
        ('SuperAdmin', 'admin-management', true),
        ('SuperAdmin', 'timetable', true),
        ('SuperAdmin', 'attendance', true),
        ('SuperAdmin', 'chat', true),
        ('SuperAdmin', 'notification', true),
        ('SuperAdmin', 'flashcards', false),
        ('SuperAdmin', 'notes', false),
        ('SuperAdmin', 'ai', true),
        ('SuperAdmin', 'dashboard', true),
        ('SuperAdmin', 'card-management', true),
        ('SuperAdmin', 'card-template', true),
        ('SuperAdmin', 'email-integration', true),
        ('SuperAdmin', 'config-management', true),
        
        -- Admin gets most features
        ('Admin', 'auth', true),
        ('Admin', 'user-management', true),
        ('Admin', 'establishment-management', false),
        ('Admin', 'grade-management', true),
        ('Admin', 'subject-management', true),
        ('Admin', 'class-management', true),
        ('Admin', 'classroom-management', true),
        ('Admin', 'student-management', true),
        ('Admin', 'teacher-management', true),
        ('Admin', 'parent-management', true),
        ('Admin', 'timetable', true),
        ('Admin', 'attendance', true),
        ('Admin', 'chat', true),
        ('Admin', 'notification', true),
        ('Admin', 'flashcards', false),
        ('Admin', 'notes', false),
        ('Admin', 'ai', true),
        ('Admin', 'dashboard', true),
        ('Admin', 'card-management', true),
        ('Admin', 'card-template', true),
        ('Admin', 'email-integration', true),
        ('Admin', 'config-management', false),
        
        -- Teacher gets teaching-focused features
        ('Teacher', 'auth', true),
        ('Teacher', 'user-management', true),
        ('Teacher', 'timetable', true),
        ('Teacher', 'attendance', true),
        ('Teacher', 'chat', true),
        ('Teacher', 'notification', true),
        ('Teacher', 'flashcards', true),
        ('Teacher', 'notes', true),
        ('Teacher', 'ai', true),
        ('Teacher', 'dashboard', true),
        
        -- Student gets learning features
        ('Student', 'auth', true),
        ('Student', 'user-management', true),
        ('Student', 'timetable', true),
        ('Student', 'chat', true),
        ('Student', 'notification', true),
        ('Student', 'flashcards', true),
        ('Student', 'notes', true),
        ('Student', 'ai', true),
        
        -- Parent gets monitoring features
        ('Parent', 'auth', true),
        ('Parent', 'user-management', true),
        ('Parent', 'attendance', true),
        ('Parent', 'timetable', true),
        ('Parent', 'chat', true),
        ('Parent', 'notification', true),
        
        -- Jerid School Admin gets full system access
        ('Jerid_School_Admin', 'auth', true),
        ('Jerid_School_Admin', 'user-management', true),
        ('Jerid_School_Admin', 'establishment-management', true),
        ('Jerid_School_Admin', 'grade-management', true),
        ('Jerid_School_Admin', 'subject-management', true),
        ('Jerid_School_Admin', 'class-management', true),
        ('Jerid_School_Admin', 'classroom-management', true),
        ('Jerid_School_Admin', 'student-management', true),
        ('Jerid_School_Admin', 'teacher-management', true),
        ('Jerid_School_Admin', 'parent-management', true),
        ('Jerid_School_Admin', 'admin-management', true),
        ('Jerid_School_Admin', 'super-admin-management', true),
        ('Jerid_School_Admin', 'b2c-client-management', true),
        ('Jerid_School_Admin', 'timetable', true),
        ('Jerid_School_Admin', 'attendance', true),
        ('Jerid_School_Admin', 'chat', true),
        ('Jerid_School_Admin', 'notification', true),
        ('Jerid_School_Admin', 'ai', true),
        ('Jerid_School_Admin', 'dashboard', true),
        ('Jerid_School_Admin', 'card-management', true),
        ('Jerid_School_Admin', 'card-template', true),
        ('Jerid_School_Admin', 'email-integration', true),
        ('Jerid_School_Admin', 'config-management', true),
        
        -- B2C Client gets limited access
        ('B2C_Client', 'auth', true),
        ('B2C_Client', 'user-management', true),
        ('B2C_Client', 'chat', true),
        ('B2C_Client', 'notification', true),
        ('B2C_Client', 'email-integration', true)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "role_service_templates"`);
    await queryRunner.query(`DROP TABLE "user_service_configs"`);
    await queryRunner.query(`DROP TABLE "service_definitions"`);
  }
}