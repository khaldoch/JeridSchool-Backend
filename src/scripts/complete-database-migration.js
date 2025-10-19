/**
 * Complete Database Migration Script
 *
 * This script creates ALL necessary tables and adds ALL required columns
 * to fix database issues in one go.
 */

const { Client } = require('pg');
const dotenv = require('dotenv');
dotenv.config();

async function runCompleteDatabaseMigration() {
  console.log('Running complete database migration...');

  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'jerid_school_db',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

  try {
    await client.connect();
    console.log('Connected to database');

    // gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required)
    console.log('Using built-in gen_random_uuid() function');

    // Create user_role_enum if it doesn't exist
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_enum') THEN
          CREATE TYPE user_role_enum AS ENUM ('Admin', 'SuperAdmin', 'Teacher', 'Student', 'Parent', 'Jerid_School_Admin', 'B2C_Client');
        END IF;
      END
      $$;
    `);
    console.log('Ensured user_role_enum exists');

    // Create activity_type_enum if it doesn't exist
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'activity_type_enum') THEN
          CREATE TYPE activity_type_enum AS ENUM ('student', 'teacher', 'parent', 'class', 'subject', 'admin', 'grade', 'classroom');
        END IF;
      END
      $$;
    `);
    console.log('Ensured activity_type_enum exists');

    // Create action_type_enum if it doesn't exist
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'action_type_enum') THEN
          CREATE TYPE action_type_enum AS ENUM ('create', 'update', 'delete');
        END IF;
      END
      $$;
    `);
    console.log('Ensured action_type_enum exists');

    // 1. Create user table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "user" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "cin" character varying,
        "firstname" character varying NOT NULL,
        "lastname" character varying NOT NULL,
        "email" character varying NOT NULL UNIQUE,
        "password" character varying NOT NULL,
        "role" user_role_enum NOT NULL,
        "gender" character varying,
        "birthday" TIMESTAMP,
        "isActive" boolean NOT NULL DEFAULT true,
        "userOnboarding" boolean NOT NULL DEFAULT false,
        "address" character varying,
        "phone" character varying,
        "avatar" character varying,
        "type" character varying,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying
      );
    `);
    console.log('Ensured user table exists');

    // 2. Create super_admin_profile table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "super_admin_profile" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL UNIQUE,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_super_admin_profile_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE
      );
    `);
    console.log('Ensured super_admin_profile table exists');

    // 3. Create etablissement table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "etablissement" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" character varying NOT NULL UNIQUE,
        "address" character varying NOT NULL,
        "logo" character varying,
        "url" character varying,
        "CMSContent" text,
        "description" text,
        "heroImage" character varying,
        "galleryImages" text[],
        "contactEmail" character varying,
        "contactPhone" character varying,
        "socialLinks" jsonb DEFAULT '{}',
        "stats" jsonb DEFAULT '{}',
        "services" text[],
        "superAdminProfileId" uuid,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_etablissement_super_admin_profile" FOREIGN KEY ("superAdminProfileId") REFERENCES "super_admin_profile"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured etablissement table exists');

    // 4. Create admin_profile table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "admin_profile" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL UNIQUE,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_admin_profile_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_admin_profile_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured admin_profile table exists');

    // 5. Create jerid_school_admin_profile table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "jerid_school_admin_profile" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL UNIQUE,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_jerid_school_admin_profile_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE
      );
    `);
    console.log('Ensured jerid_school_admin_profile table exists');

    // 6. Create parent_profile table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "parent_profile" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL UNIQUE,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_parent_profile_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_parent_profile_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured parent_profile table exists');

    // 7. Create grade table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "grade" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" character varying NOT NULL,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_grade_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured grade table exists');

    // 8. Create class table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "class" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" character varying NOT NULL,
        "gradeId" uuid NOT NULL,
        "supervisorId" uuid NOT NULL,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_class_grade" FOREIGN KEY ("gradeId") REFERENCES "grade"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_class_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured class table exists');

    // 9. Create student_profile table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "student_profile" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL UNIQUE,
        "gradeLevel" character varying,
        "enrolledDate" TIMESTAMP,
        "isPaid" boolean DEFAULT false,
        "parentId" uuid,
        "classId" uuid,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_student_profile_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_student_profile_parent" FOREIGN KEY ("parentId") REFERENCES "parent_profile"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_student_profile_class" FOREIGN KEY ("classId") REFERENCES "class"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_student_profile_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured student_profile table exists');

    // 10. Create teacher_profile table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "teacher_profile" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL UNIQUE,
        "title" character varying,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_teacher_profile_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_teacher_profile_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured teacher_profile table exists');

    // 11. Create b2c_client_profile table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "b2c_client_profile" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL UNIQUE,
        "enrolledDate" TIMESTAMP,
        "schoolName" character varying,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_b2c_client_profile_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_b2c_client_profile_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured b2c_client_profile table exists');

    // 11. Create subject table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "subject" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" character varying NOT NULL,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_subject_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured subject table exists');

    // 12. Create teacher_subjects junction table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "teacher_subjects" (
        "teacher_profile_id" uuid NOT NULL,
        "subject_id" uuid NOT NULL,
        PRIMARY KEY ("teacher_profile_id", "subject_id"),
        CONSTRAINT "FK_teacher_subjects_teacher" FOREIGN KEY ("teacher_profile_id") REFERENCES "teacher_profile"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_teacher_subjects_subject" FOREIGN KEY ("subject_id") REFERENCES "subject"("id") ON DELETE CASCADE
      );
    `);
    console.log('Ensured teacher_subjects table exists');

    // 13. Create classroom table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "classroom" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" character varying NOT NULL,
        "type" character varying NOT NULL,
        "capacity" integer DEFAULT 0,
        "floor" character varying,
        "building" character varying,
        "featuresText" text,
        "notes" text,
        "isActive" boolean DEFAULT true,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_classroom_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);

    // Check if floor column exists in classroom table
    const floorColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'classroom' AND column_name = 'floor';
    `);

    // Add floor column if it doesn't exist
    if (floorColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "classroom" ADD COLUMN "floor" character varying;
      `);
      console.log('Added floor column to classroom table');
    } else {
      console.log('floor column already exists in classroom table');
    }

    // Check if building column exists in classroom table
    const buildingColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'classroom' AND column_name = 'building';
    `);

    // Add building column if it doesn't exist
    if (buildingColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "classroom" ADD COLUMN "building" character varying;
      `);
      console.log('Added building column to classroom table');
    } else {
      console.log('building column already exists in classroom table');
    }

    // Check if featuresText column exists in classroom table
    const featuresTextColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'classroom' AND column_name = 'featuresText';
    `);

    // Add featuresText column if it doesn't exist
    if (featuresTextColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "classroom" ADD COLUMN "featuresText" text;
      `);
      console.log('Added featuresText column to classroom table');
    } else {
      console.log('featuresText column already exists in classroom table');
    }

    // Check if notes column exists in classroom table
    const notesColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'classroom' AND column_name = 'notes';
    `);

    // Add notes column if it doesn't exist
    if (notesColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "classroom" ADD COLUMN "notes" text;
      `);
      console.log('Added notes column to classroom table');
    } else {
      console.log('notes column already exists in classroom table');
    }

    // Check if isActive column exists in classroom table
    const isActiveColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'classroom' AND column_name = 'isActive';
    `);

    // Add isActive column if it doesn't exist
    if (isActiveColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "classroom" ADD COLUMN "isActive" boolean DEFAULT true;
      `);
      console.log('Added isActive column to classroom table');
    } else {
      console.log('isActive column already exists in classroom table');
    }
    console.log('Ensured classroom table exists');

    // 14. Create card table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "card" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "themeNumber" integer DEFAULT 1,
        "colorNumber" integer DEFAULT 1,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_card_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured card table exists');

    // 15. Create timetable table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "timetable" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "data" jsonb,
        "inputData" jsonb,
        "description" character varying,
        "academicYear" character varying,
        "isActive" boolean DEFAULT true,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_timetable_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured timetable table exists');

    // 16. Drop and recreate session table with all required columns
    await client.query(`DROP TABLE IF EXISTS "session" CASCADE;`);
    await client.query(`
      CREATE TABLE "session" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        "teacherId" uuid,
        "teacherName" character varying,
        "className" character varying NOT NULL,
        "classId" uuid,
        "subjectName" character varying NOT NULL,
        "subjectId" uuid,
        "day" character varying NOT NULL,
        "timeSlot" character varying NOT NULL,
        "date" date NOT NULL,
        "status" character varying DEFAULT 'pending',
        "notes" text,
        "timetableEntryId" uuid,
        "studentCount" integer DEFAULT 0,
        "presentCount" integer DEFAULT 0,
        "absentCount" integer DEFAULT 0,
        "lateCount" integer DEFAULT 0,
        "leftEarlyCount" integer DEFAULT 0,
        "attendanceTaken" boolean DEFAULT false,
        "etablissementId" uuid,
        CONSTRAINT "FK_session_class" FOREIGN KEY ("classId") REFERENCES "class"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_session_subject" FOREIGN KEY ("subjectId") REFERENCES "subject"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_session_teacher" FOREIGN KEY ("teacherId") REFERENCES "teacher_profile"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured session table exists');

    // 17. Create attendance table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "attendance" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "status" character varying NOT NULL,
        "notes" text,
        "studentId" uuid NOT NULL,
        "sessionId" uuid NOT NULL,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_attendance_student" FOREIGN KEY ("studentId") REFERENCES "student_profile"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_attendance_session" FOREIGN KEY ("sessionId") REFERENCES "session"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_attendance_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE SET NULL
      );
    `);
    console.log('Ensured attendance table exists');

    // Add timetableEntryId column to attendance table if it doesn't exist
    const timetableEntryIdColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'attendance' AND column_name = 'timetableEntryId';
    `);

    if (timetableEntryIdColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "attendance" ADD COLUMN "timetableEntryId" uuid;
      `);
      console.log('Added timetableEntryId column to attendance table');
    } else {
      console.log('timetableEntryId column already exists in attendance table');
    }

    // 18. Drop existing conversation and message tables if they exist
    await client.query(`
      DROP TABLE IF EXISTS "message" CASCADE;
      DROP TABLE IF EXISTS "conversation_participants" CASCADE;
      DROP TABLE IF EXISTS "conversation" CASCADE;
    `);
    console.log('Dropped existing chat tables if they existed');

    // 19. Create conversation table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "conversation" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" character varying,
        "isGroupChat" boolean DEFAULT false,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying
      );
    `);
    console.log('Ensured conversation table exists');

    // 20. Create conversation_participants junction table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "conversation_participants" (
        "conversation_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        PRIMARY KEY ("conversation_id", "user_id"),
        CONSTRAINT "FK_conversation_participants_conversation" FOREIGN KEY ("conversation_id") REFERENCES "conversation"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_conversation_participants_user" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE
      );
    `);
    console.log('Ensured conversation_participants table exists');

    // 21. Create message table with file upload support
    await client.query(`
      CREATE TABLE IF NOT EXISTS "message" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "content" text NOT NULL DEFAULT '',
        "fileName" character varying,
        "filePath" character varying,
        "fileSize" integer,
        "mimeType" character varying,
        "messageType" character varying DEFAULT 'text' NOT NULL,
        "sender_id" uuid NOT NULL,
        "senderId" uuid NOT NULL,
        "conversation_id" uuid NOT NULL,
        "conversationId" uuid NOT NULL,
        "isRead" boolean DEFAULT false,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "FK_message_conversation" FOREIGN KEY ("conversation_id") REFERENCES "conversation"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_message_user" FOREIGN KEY ("sender_id") REFERENCES "user"("id") ON DELETE CASCADE
      );
    `);
    console.log('Ensured message table exists with file upload support');

    // 21.1. Add file upload columns to existing message table if they don't exist
    try {
      // Check if fileName column exists
      const fileNameColumnExists = await client.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'message' AND column_name = 'fileName';
      `);

      if (fileNameColumnExists.rows.length === 0) {
        console.log('Adding file upload columns to existing message table...');
        
        await client.query(`
          ALTER TABLE "message" 
          ADD COLUMN IF NOT EXISTS "fileName" character varying,
          ADD COLUMN IF NOT EXISTS "filePath" character varying,
          ADD COLUMN IF NOT EXISTS "fileSize" integer,
          ADD COLUMN IF NOT EXISTS "mimeType" character varying,
          ADD COLUMN IF NOT EXISTS "messageType" character varying DEFAULT 'text' NOT NULL;
        `);
        
        console.log('Added file upload columns to message table');
      } else {
        console.log('File upload columns already exist in message table');
      }
    } catch (error) {
      console.log('Error adding file upload columns (they might already exist):', error.message);
    }

    // 20. Create notification table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "notification" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "title" character varying NOT NULL,
        "content" text NOT NULL,
        "type" character varying NOT NULL,
        "read" boolean DEFAULT false,
        "userId" uuid NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "FK_notification_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE
      );
    `);
    console.log('Ensured notification table exists');

    // 21. Create activity_log table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "activity_log" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "type" activity_type_enum NOT NULL,
        "action" action_type_enum NOT NULL,
        "entityId" character varying NOT NULL,
        "entityName" character varying NOT NULL,
        "timestamp" TIMESTAMP NOT NULL DEFAULT now(),
        "details" text,
        "performedById" character varying NOT NULL,
        "performedByName" character varying NOT NULL,
        "performedByRole" character varying,
        "etablissementId" character varying,
        CONSTRAINT "PK_activity_log" PRIMARY KEY ("id")
      );
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS "IDX_activity_log_type" ON "activity_log" ("type");
      CREATE INDEX IF NOT EXISTS "IDX_activity_log_entityId" ON "activity_log" ("entityId");
      CREATE INDEX IF NOT EXISTS "IDX_activity_log_timestamp" ON "activity_log" ("timestamp");
      CREATE INDEX IF NOT EXISTS "IDX_activity_log_performedById" ON "activity_log" ("performedById");
      CREATE INDEX IF NOT EXISTS "IDX_activity_log_etablissementId" ON "activity_log" ("etablissementId");
    `);
    console.log('Ensured activity_log table and indexes exist');

    // 21. Drop existing flashcard tables if they exist
    await client.query(`
      DROP TABLE IF EXISTS "flashcard_card" CASCADE;
      DROP TABLE IF EXISTS "flashcard_deck" CASCADE;
    `);
    console.log('Dropped existing flashcard tables if they existed');

    // 22. Drop existing notes tables if they exist
    await client.query(`
      DROP TABLE IF EXISTS "note" CASCADE;
      DROP TABLE IF EXISTS "notes_collection" CASCADE;
    `);
    console.log('Dropped existing notes tables if they existed');

    // 23. Create notes_collection table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "notes_collection" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "name" character varying NOT NULL,
        "visibility" character varying NOT NULL DEFAULT 'private',
        "ownerId" uuid NOT NULL,
        "noteCount" integer NOT NULL DEFAULT 0,
        "topic" character varying,
        "createdBy" character varying,
        "updatedBy" character varying,
        "etablissementId" uuid,
        CONSTRAINT "FK_notes_collection_user" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE
      );
    `);
    console.log('Ensured notes_collection table exists');

    // 24. Create note table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "note" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "title" character varying NOT NULL,
        "content" text NOT NULL,
        "order" integer NOT NULL DEFAULT 0,
        "collectionId" uuid NOT NULL,
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_note_notes_collection" FOREIGN KEY ("collectionId") REFERENCES "notes_collection"("id") ON DELETE CASCADE
      );
    `);
    console.log('Ensured note table exists');

    // Check if notes_collection table exists
    const notesCollectionTableExists = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_name = 'notes_collection';
    `);

    if (notesCollectionTableExists.rows.length === 0) {
      console.log('notes_collection table does not exist, creating it...');
      await client.query(`
        CREATE TABLE IF NOT EXISTS "notes_collection" (
          "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
          "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
          "name" character varying NOT NULL,
          "visibility" character varying NOT NULL DEFAULT 'private',
          "ownerId" uuid NOT NULL,
          "noteCount" integer NOT NULL DEFAULT 0,
          "topic" character varying,
          "createdBy" character varying,
          "updatedBy" character varying,
          "etablissementId" uuid,
          CONSTRAINT "FK_notes_collection_user" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE
        );
      `);
      console.log('Created notes_collection table');
    } else {
      console.log('notes_collection table already exists');
    }

    // Check if note table exists
    const noteTableExists = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_name = 'note';
    `);

    if (noteTableExists.rows.length === 0) {
      console.log('note table does not exist, creating it...');
      await client.query(`
        CREATE TABLE IF NOT EXISTS "note" (
          "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
          "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
          "title" character varying NOT NULL,
          "content" text NOT NULL,
          "order" integer NOT NULL DEFAULT 0,
          "collectionId" uuid NOT NULL,
          "createdBy" character varying,
          "updatedBy" character varying,
          CONSTRAINT "FK_note_notes_collection" FOREIGN KEY ("collectionId") REFERENCES "notes_collection"("id") ON DELETE CASCADE
        );
      `);
      console.log('Created note table');
    } else {
      console.log('note table already exists');
    }

    // 25. Create flashcard_deck table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "flashcard_deck" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" character varying NOT NULL,
        "visibility" character varying DEFAULT 'private',
        "ownerId" uuid NOT NULL,
        "cardCount" integer DEFAULT 0,
        "etablissementId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_flashcard_deck_user" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE
      );
    `);
    console.log('Ensured flashcard_deck table exists');

    // 26. Create flashcard_card table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "flashcard_card" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "frontText" text NOT NULL,
        "frontImage" character varying,
        "backText" text NOT NULL,
        "backImage" character varying,
        "order" integer DEFAULT 0,
        "deckId" uuid NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_flashcard_card_deck" FOREIGN KEY ("deckId") REFERENCES "flashcard_deck"("id") ON DELETE CASCADE
      );
    `);
    console.log('Ensured flashcard_card table exists');

    console.log('Complete database migration completed successfully');
  } catch (error) {
    console.error('Error during complete database migration:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

// Run the migration
runCompleteDatabaseMigration();
