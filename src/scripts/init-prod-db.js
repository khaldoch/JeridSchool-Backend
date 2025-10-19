/**
 * Production Database Initialization Script
 *
 * This script initializes the database for production deployment using direct SQL commands.
 * It runs the custom migration and creates a default super admin user.
 */

const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

async function initProductionDatabase() {
  console.log('Initializing production database...');

  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'jerid_school',
    ssl: process.env.DB_SSL === 'true'
      ? { rejectUnauthorized: false }
      : false,
  });

  try {
    await client.connect();
    console.log('Connected to database');

    // Create migrations table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS "migrations" (
        "id" SERIAL PRIMARY KEY,
        "timestamp" BIGINT NOT NULL,
        "name" character varying NOT NULL
      );
    `);

    // gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required)
    await client.query(`
      -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required)
    `);

    // Create enums if they don't exist
    try {
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_enum') THEN
            CREATE TYPE user_role_enum AS ENUM ('Admin', 'SuperAdmin', 'Teacher', 'Student', 'Parent', 'Jerid_School_Admin', 'B2C_Client');
          END IF;
        END
        $$;
      `);
    } catch (error) {
      console.log('Warning: Error creating user_role_enum:', error.message);
    }

    try {
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_status_enum') THEN
            CREATE TYPE session_status_enum AS ENUM ('ongoing', 'reported', 'canceled');
          END IF;
        END
        $$;
      `);
    } catch (error) {
      console.log('Warning: Error creating session_status_enum:', error.message);
    }

    try {
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'attendance_status_enum') THEN
            CREATE TYPE attendance_status_enum AS ENUM ('present', 'absent', 'late', 'left_early');
          END IF;
        END
        $$;
      `);
    } catch (error) {
      console.log('Warning: Error creating attendance_status_enum:', error.message);
    }

    // Add createdBy and updatedBy columns to profile tables if they don't exist
    try {
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'super_admin_profile' AND column_name = 'createdBy'
          ) THEN
            ALTER TABLE "super_admin_profile" ADD COLUMN "createdBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'super_admin_profile' AND column_name = 'updatedBy'
          ) THEN
            ALTER TABLE "super_admin_profile" ADD COLUMN "updatedBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'admin_profile' AND column_name = 'createdBy'
          ) THEN
            ALTER TABLE "admin_profile" ADD COLUMN "createdBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'admin_profile' AND column_name = 'updatedBy'
          ) THEN
            ALTER TABLE "admin_profile" ADD COLUMN "updatedBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'teacher_profile' AND column_name = 'createdBy'
          ) THEN
            ALTER TABLE "teacher_profile" ADD COLUMN "createdBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'teacher_profile' AND column_name = 'updatedBy'
          ) THEN
            ALTER TABLE "teacher_profile" ADD COLUMN "updatedBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'student_profile' AND column_name = 'createdBy'
          ) THEN
            ALTER TABLE "student_profile" ADD COLUMN "createdBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'student_profile' AND column_name = 'updatedBy'
          ) THEN
            ALTER TABLE "student_profile" ADD COLUMN "updatedBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'parent_profile' AND column_name = 'createdBy'
          ) THEN
            ALTER TABLE "parent_profile" ADD COLUMN "createdBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'parent_profile' AND column_name = 'updatedBy'
          ) THEN
            ALTER TABLE "parent_profile" ADD COLUMN "updatedBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'jerid_school_admin_profile' AND column_name = 'createdBy'
          ) THEN
            ALTER TABLE "jerid_school_admin_profile" ADD COLUMN "createdBy" character varying;
          END IF;

          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'jerid_school_admin_profile' AND column_name = 'updatedBy'
          ) THEN
            ALTER TABLE "jerid_school_admin_profile" ADD COLUMN "updatedBy" character varying;
          END IF;
        END
        $$;
      `);
      console.log('Added createdBy and updatedBy columns to profile tables if needed');
    } catch (error) {
      console.log('Warning: Error adding createdBy and updatedBy columns:', error.message);
    }

    // Add url column to etablissement table if it doesn't exist
    try {
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'url'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "url" character varying;
          END IF;
        END
        $$;
      `);
      console.log('Added url column to etablissement table if needed');
    } catch (error) {
      console.log('Warning: Error adding url column to etablissement table:', error.message);
    }

    // Fix etablissement relations
    try {
      // Add isActive column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'isActive'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "isActive" boolean NOT NULL DEFAULT true;
          END IF;
        END
        $$;
      `);

      // Add superAdminProfileId column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'superAdminProfileId'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "superAdminProfileId" uuid;
          END IF;
        END
        $$;
      `);

      // Add foreign key constraint if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints
            WHERE constraint_name = 'FK_etablissement_super_admin_profile'
            AND table_name = 'etablissement'
          ) THEN
            ALTER TABLE "etablissement"
            ADD CONSTRAINT "FK_etablissement_super_admin_profile"
            FOREIGN KEY ("superAdminProfileId")
            REFERENCES "super_admin_profile"("id")
            ON DELETE SET NULL;
          END IF;
        END
        $$;
      `);

      console.log('Fixed etablissement relations if needed');
    } catch (error) {
      console.log('Warning: Error fixing etablissement relations:', error.message);
    }

    // Add missing columns to etablissement
    try {
      // Add CMSContent column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'CMSContent'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "CMSContent" text;
          END IF;
        END
        $$;
      `);

      // Add description column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'description'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "description" text;
          END IF;
        END
        $$;
      `);

      // Add heroImage column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'heroImage'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "heroImage" character varying;
          END IF;
        END
        $$;
      `);

      // Add galleryImages column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'galleryImages'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "galleryImages" text[];
          END IF;
        END
        $$;
      `);

      // Add contactEmail column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'contactEmail'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "contactEmail" character varying;
          END IF;
        END
        $$;
      `);

      // Add contactPhone column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'contactPhone'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "contactPhone" character varying;
          END IF;
        END
        $$;
      `);

      // Add socialLinks column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'socialLinks'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "socialLinks" jsonb DEFAULT '{}';
          END IF;
        END
        $$;
      `);

      // Add stats column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'stats'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "stats" jsonb DEFAULT '{}';
          END IF;
        END
        $$;
      `);

      // Add services column if it doesn't exist
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'etablissement' AND column_name = 'services'
          ) THEN
            ALTER TABLE "etablissement" ADD COLUMN "services" text[];
          END IF;
        END
        $$;
      `);

      console.log('Added missing columns to etablissement if needed');
    } catch (error) {
      console.log('Warning: Error adding missing columns to etablissement:', error.message);
    }

    // Run the production deployment migration
    console.log('Running production deployment migration...');

    // Read the migration file
    const migrationPath = path.join(__dirname, '../database/migrations/1750100000000-ProductionDeployment.ts');

    if (fs.existsSync(migrationPath)) {
      // Check if migration has already been run
      const migrationCheck = await client.query(
        `SELECT * FROM "migrations" WHERE "name" = $1`,
        ['ProductionDeployment1750100000000']
      );

      if (migrationCheck.rows.length === 0) {
        // Run the migration manually
        const migrationContent = fs.readFileSync(migrationPath, 'utf8');

        // Extract SQL queries from the migration file
        const upQueries = extractSqlQueries(migrationContent);

        // Execute each query
        for (const query of upQueries) {
          try {
            await client.query(query);
          } catch (error) {
            console.log(`Warning: Error executing query: ${error.message}`);
            // Continue with next query
          }
        }

        // Record the migration
        await client.query(
          `INSERT INTO "migrations" ("timestamp", "name") VALUES ($1, $2)`,
          [1750100000000, 'ProductionDeployment1750100000000']
        );

        console.log('Production deployment migration completed');
      } else {
        console.log('Production deployment migration already applied');
      }
    } else {
      console.error('Migration file not found:', migrationPath);
    }

    // Create default super admin if none exists
    const superAdminResult = await client.query(
      `SELECT * FROM "user" WHERE "role" = $1 LIMIT 1`,
      ['SUPER_ADMIN']
    );

    if (superAdminResult.rows.length === 0) {
      console.log('Creating default super admin...');

      // Generate a secure password
      const salt = await bcrypt.genSalt();
      const hashedPassword = await bcrypt.hash('Admin@123', salt);

      // Insert super admin user
      const userId = uuidv4();
      await client.query(
        `INSERT INTO "user" (
          "id", "firstname", "lastname", "email", "password", "role", "isActive", "type", "avatar", "gender"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          userId,
          'Super',
          'Admin',
          'admin@jeridschool.com',
          hashedPassword,
          'SUPER_ADMIN',
          true,
          'SuperAdmin',
          'https://ui-avatars.com/api/?name=Super+Admin&background=random',
          'm'
        ]
      );

      // Insert super admin profile
      await client.query(
        `INSERT INTO "super_admin_profile" ("userId") VALUES ($1)`,
        [userId]
      );

      console.log('Default super admin created');
      console.log('Email: admin@jeridschool.com');
      console.log('Password: Admin@123');
      console.log('IMPORTANT: Change this password immediately after first login!');
    } else {
      console.log('Super admin already exists, skipping creation');
    }

    console.log('Database initialization completed successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

// Helper function to extract SQL queries from migration file
function extractSqlQueries(migrationContent) {
  const queries = [];

  // Find all queryRunner.query calls
  const regex = /queryRunner\.query\(`([\s\S]*?)`\)/g;
  let match;

  while ((match = regex.exec(migrationContent)) !== null) {
    // Get the SQL query
    let query = match[1].trim();

    // Skip empty queries
    if (query) {
      queries.push(query);
    }
  }

  return queries;
}

// Run the initialization
initProductionDatabase();
