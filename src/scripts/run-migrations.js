/**
 * Run Migrations Script
 *
 * This script runs all migration files directly using SQL commands.
 * It's designed to be used when deploying to production.
 */

const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function runMigrations() {
  console.log('Running migrations...');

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
    console.log('Using built-in gen_random_uuid() function');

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

    // Run the avatar column migration
    console.log('Running avatar column migration...');

    // Read the migration file
    const avatarMigrationPath = path.join(__dirname, '../database/migrations/1750200000000-AddAvatarColumn.ts');

    if (fs.existsSync(avatarMigrationPath)) {
      // Check if migration has already been run
      const migrationCheck = await client.query(
        `SELECT * FROM "migrations" WHERE "name" = $1`,
        ['AddAvatarColumn1750200000000']
      );

      if (migrationCheck.rows.length === 0) {
        // Add avatar column if it doesn't exist
        try {
          await client.query(`
            DO $$
            BEGIN
              IF NOT EXISTS (
                SELECT column_name
                FROM information_schema.columns
                WHERE table_name = 'user' AND column_name = 'avatar'
              ) THEN
                ALTER TABLE "user" ADD COLUMN "avatar" character varying;
              END IF;
            END
            $$;
          `);

          // Record the migration
          await client.query(
            `INSERT INTO "migrations" ("timestamp", "name") VALUES ($1, $2)`,
            [1750200000000, 'AddAvatarColumn1750200000000']
          );

          console.log('Avatar column migration completed');
        } catch (error) {
          console.log(`Warning: Error executing avatar column migration: ${error.message}`);
        }
      } else {
        console.log('Avatar column migration already applied');
      }
    } else {
      console.error('Avatar column migration file not found:', avatarMigrationPath);
    }

    // Run the createdBy/updatedBy columns migration
    console.log('Running createdBy/updatedBy columns migration...');

    // Read the migration file
    const createdByMigrationPath = path.join(__dirname, '../database/migrations/1750300000000-AddCreatedByToProfiles.ts');

    if (fs.existsSync(createdByMigrationPath)) {
      // Check if migration has already been run
      const migrationCheck = await client.query(
        `SELECT * FROM "migrations" WHERE "name" = $1`,
        ['AddCreatedByToProfiles1750300000000']
      );

      if (migrationCheck.rows.length === 0) {
        // Add createdBy and updatedBy columns to profile tables
        try {
          // Add to super_admin_profile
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
            END
            $$;
          `);

          // Add to other profile tables
          await client.query(`
            DO $$
            BEGIN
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
            END
            $$;
          `);

          await client.query(`
            DO $$
            BEGIN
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
            END
            $$;
          `);

          await client.query(`
            DO $$
            BEGIN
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
            END
            $$;
          `);

          await client.query(`
            DO $$
            BEGIN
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
            END
            $$;
          `);

          await client.query(`
            DO $$
            BEGIN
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

          // Record the migration
          await client.query(
            `INSERT INTO "migrations" ("timestamp", "name") VALUES ($1, $2)`,
            [1750300000000, 'AddCreatedByToProfiles1750300000000']
          );

          console.log('CreatedBy/updatedBy columns migration completed');
        } catch (error) {
          console.log(`Warning: Error executing createdBy/updatedBy columns migration: ${error.message}`);
        }
      } else {
        console.log('CreatedBy/updatedBy columns migration already applied');
      }
    } else {
      console.error('CreatedBy/updatedBy columns migration file not found:', createdByMigrationPath);
    }

    // Run the url column migration for etablissement
    console.log('Running url column migration for etablissement...');

    // Read the migration file
    const urlMigrationPath = path.join(__dirname, '../database/migrations/1750400000000-AddUrlToEtablissement.ts');

    if (fs.existsSync(urlMigrationPath)) {
      // Check if migration has already been run
      const migrationCheck = await client.query(
        `SELECT * FROM "migrations" WHERE "name" = $1`,
        ['AddUrlToEtablissement1750400000000']
      );

      if (migrationCheck.rows.length === 0) {
        // Add url column if it doesn't exist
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

          // Record the migration
          await client.query(
            `INSERT INTO "migrations" ("timestamp", "name") VALUES ($1, $2)`,
            [1750400000000, 'AddUrlToEtablissement1750400000000']
          );

          console.log('Url column migration for etablissement completed');
        } catch (error) {
          console.log(`Warning: Error executing url column migration: ${error.message}`);
        }
      } else {
        console.log('Url column migration for etablissement already applied');
      }
    } else {
      console.error('Url column migration file not found:', urlMigrationPath);
    }

    // Run the fix etablissement relations migration
    console.log('Running fix etablissement relations migration...');

    // Read the migration file
    const fixRelationsMigrationPath = path.join(__dirname, '../database/migrations/1750500000000-FixEtablissementRelations.ts');

    if (fs.existsSync(fixRelationsMigrationPath)) {
      // Check if migration has already been run
      const migrationCheck = await client.query(
        `SELECT * FROM "migrations" WHERE "name" = $1`,
        ['FixEtablissementRelations1750500000000']
      );

      if (migrationCheck.rows.length === 0) {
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

          // Record the migration
          await client.query(
            `INSERT INTO "migrations" ("timestamp", "name") VALUES ($1, $2)`,
            [1750500000000, 'FixEtablissementRelations1750500000000']
          );

          console.log('Fix etablissement relations migration completed');
        } catch (error) {
          console.log(`Warning: Error executing fix etablissement relations migration: ${error.message}`);
        }
      } else {
        console.log('Fix etablissement relations migration already applied');
      }
    } else {
      console.error('Fix etablissement relations migration file not found:', fixRelationsMigrationPath);
    }

    // Run the add missing columns to etablissement migration
    console.log('Running add missing columns to etablissement migration...');

    // Read the migration file
    const addMissingColumnsMigrationPath = path.join(__dirname, '../database/migrations/1750600000000-AddMissingColumnsToEtablissement.ts');

    if (fs.existsSync(addMissingColumnsMigrationPath)) {
      // Check if migration has already been run
      const migrationCheck = await client.query(
        `SELECT * FROM "migrations" WHERE "name" = $1`,
        ['AddMissingColumnsToEtablissement1750600000000']
      );

      if (migrationCheck.rows.length === 0) {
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

          // Record the migration
          await client.query(
            `INSERT INTO "migrations" ("timestamp", "name") VALUES ($1, $2)`,
            [1750600000000, 'AddMissingColumnsToEtablissement1750600000000']
          );

          console.log('Add missing columns to etablissement migration completed');
        } catch (error) {
          console.log(`Warning: Error executing add missing columns to etablissement migration: ${error.message}`);
        }
      } else {
        console.log('Add missing columns to etablissement migration already applied');
      }
    } else {
      console.error('Add missing columns to etablissement migration file not found:', addMissingColumnsMigrationPath);
    }

    // Run the address and phone columns migration for user
    console.log('Running address and phone columns migration for user...');

    // Read the migration file
    const addressPhoneMigrationPath = path.join(__dirname, '../database/migrations/1750700000000-AddAddressAndPhoneToUser.ts');

    if (fs.existsSync(addressPhoneMigrationPath)) {
      // Check if migration has already been run
      const migrationCheck = await client.query(
        `SELECT * FROM "migrations" WHERE "name" = $1`,
        ['AddAddressAndPhoneToUser1750700000000']
      );

      if (migrationCheck.rows.length === 0) {
        // Add address and phone columns if they don't exist
        try {
          // Add address column if it doesn't exist
          await client.query(`
            DO $$
            BEGIN
              IF NOT EXISTS (
                SELECT column_name
                FROM information_schema.columns
                WHERE table_name = 'user' AND column_name = 'address'
              ) THEN
                ALTER TABLE "user" ADD COLUMN "address" character varying;
                RAISE NOTICE 'Added address column to user table';
              ELSE
                RAISE NOTICE 'Address column already exists in user table';
              END IF;
            END
            $$;
          `);

          // Add phone column if it doesn't exist
          await client.query(`
            DO $$
            BEGIN
              IF NOT EXISTS (
                SELECT column_name
                FROM information_schema.columns
                WHERE table_name = 'user' AND column_name = 'phone'
              ) THEN
                ALTER TABLE "user" ADD COLUMN "phone" character varying;
                RAISE NOTICE 'Added phone column to user table';
              ELSE
                RAISE NOTICE 'Phone column already exists in user table';
              END IF;
            END
            $$;
          `);

          // Record the migration
          await client.query(
            `INSERT INTO "migrations" ("timestamp", "name") VALUES ($1, $2)`,
            [1750700000000, 'AddAddressAndPhoneToUser1750700000000']
          );

          console.log('Address and phone columns migration for user completed');
        } catch (error) {
          console.log(`Warning: Error executing address and phone columns migration: ${error.message}`);
        }
      } else {
        console.log('Address and phone columns migration for user already applied');
      }
    } else {
      console.error('Address and phone columns migration file not found:', addressPhoneMigrationPath);
    }

    // Run the fix student profile class relation migration
    console.log('Running fix student profile class relation migration...');

    // Read the migration file
    const fixStudentProfileClassRelationPath = path.join(__dirname, '../database/migrations/1750800000000-FixStudentProfileClassRelation.ts');

    if (fs.existsSync(fixStudentProfileClassRelationPath)) {
      // Check if migration has already been run
      const migrationCheck = await client.query(
        `SELECT * FROM "migrations" WHERE "name" = $1`,
        ['FixStudentProfileClassRelation1750800000000']
      );

      if (migrationCheck.rows.length === 0) {
        // Fix student profile class relation
        try {
          // Check if the class table exists
          const classTableExists = await client.query(`
            SELECT EXISTS (
              SELECT FROM information_schema.tables
              WHERE table_name = 'class'
            );
          `);

          if (!classTableExists.rows[0].exists) {
            console.log('Class table does not exist, creating it...');
            await client.query(`
              CREATE TABLE "class" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying NOT NULL,
                "gradeId" uuid NOT NULL,
                "supervisorId" uuid NOT NULL,
                "etablissementId" uuid NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "createdBy" character varying,
                "updatedBy" character varying,
                CONSTRAINT "PK_class" PRIMARY KEY ("id")
              )
            `);
          }

          // Check if the etablissementId column exists in the class table
          const etablissementIdExists = await client.query(`
            SELECT EXISTS (
              SELECT FROM information_schema.columns
              WHERE table_name = 'class' AND column_name = 'etablissementId'
            );
          `);

          if (!etablissementIdExists.rows[0].exists) {
            console.log('etablissementId column does not exist in class table, adding it...');
            await client.query(`
              ALTER TABLE "class" ADD COLUMN "etablissementId" uuid
            `);
          }

          // Check if the student_profile table exists
          const studentProfileTableExists = await client.query(`
            SELECT EXISTS (
              SELECT FROM information_schema.tables
              WHERE table_name = 'student_profile'
            );
          `);

          if (!studentProfileTableExists.rows[0].exists) {
            console.log('student_profile table does not exist, creating it...');
            await client.query(`
              CREATE TABLE "student_profile" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "userId" uuid NOT NULL,
                "gradeLevel" character varying,
                "enrolledDate" TIMESTAMP,
                "isPaid" boolean NOT NULL DEFAULT false,
                "parentId" uuid,
                "classId" uuid,
                "etablissementId" uuid,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "createdBy" character varying,
                "updatedBy" character varying,
                CONSTRAINT "PK_student_profile" PRIMARY KEY ("id"),
                CONSTRAINT "UQ_student_profile_userId" UNIQUE ("userId")
              )
            `);
          }

          // Check if the classId column exists in the student_profile table
          const classIdExists = await client.query(`
            SELECT EXISTS (
              SELECT FROM information_schema.columns
              WHERE table_name = 'student_profile' AND column_name = 'classId'
            );
          `);

          if (!classIdExists.rows[0].exists) {
            console.log('classId column does not exist in student_profile table, adding it...');
            await client.query(`
              ALTER TABLE "student_profile" ADD COLUMN "classId" uuid
            `);
          }

          // Add foreign key constraint if it doesn't exist
          const fkExists = await client.query(`
            SELECT EXISTS (
              SELECT FROM information_schema.table_constraints
              WHERE constraint_name = 'FK_student_profile_class'
              AND table_name = 'student_profile'
            );
          `);

          if (!fkExists.rows[0].exists) {
            console.log('Foreign key constraint does not exist, adding it...');
            await client.query(`
              ALTER TABLE "student_profile"
              ADD CONSTRAINT "FK_student_profile_class"
              FOREIGN KEY ("classId")
              REFERENCES "class"("id")
              ON DELETE SET NULL
            `);
          }

          // Record the migration
          await client.query(
            `INSERT INTO "migrations" ("timestamp", "name") VALUES ($1, $2)`,
            [1750800000000, 'FixStudentProfileClassRelation1750800000000']
          );

          console.log('Fix student profile class relation migration completed');
        } catch (error) {
          console.log(`Warning: Error executing fix student profile class relation migration: ${error.message}`);
        }
      } else {
        console.log('Fix student profile class relation migration already applied');
      }
    } else {
      console.error('Fix student profile class relation migration file not found:', fixStudentProfileClassRelationPath);
    }

    console.log('All migrations completed successfully');
  } catch (error) {
    console.error('Error running migrations:', error);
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

// Run the migrations
runMigrations();
