/**
 * Comprehensive Migration Script
 *
 * This script creates all necessary tables and adds all required columns
 * to fix database issues in one go.
 */

const { Client } = require('pg');
require('dotenv').config();

async function runComprehensiveMigration() {
  console.log('Running comprehensive migration...');

  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'jerid_school_db',
    ssl: process.env.DB_SSL === 'true'
      ? { rejectUnauthorized: false }
      : false,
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

    // Create user table if it doesn't exist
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

    // Create super_admin_profile table if it doesn't exist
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

    // Create etablissement table if it doesn't exist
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

    // Check if url column exists in etablissement table
    const urlColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'etablissement' AND column_name = 'url';
    `);

    // Add url column if it doesn't exist
    if (urlColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "etablissement" ADD COLUMN "url" character varying;
      `);
      console.log('Added url column to etablissement table');
    } else {
      console.log('url column already exists in etablissement table');
    }

    // Check if CMSContent column exists in etablissement table
    const cmsContentColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'etablissement' AND column_name = 'CMSContent';
    `);

    // Add CMSContent column if it doesn't exist
    if (cmsContentColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "etablissement" ADD COLUMN "CMSContent" text;
      `);
      console.log('Added CMSContent column to etablissement table');
    } else {
      console.log('CMSContent column already exists in etablissement table');
    }

    // Check if description column exists in etablissement table
    const descriptionColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'etablissement' AND column_name = 'description';
    `);

    // Add description column if it doesn't exist
    if (descriptionColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "etablissement" ADD COLUMN "description" text;
      `);
      console.log('Added description column to etablissement table');
    } else {
      console.log('description column already exists in etablissement table');
    }

    // Check if heroImage column exists in etablissement table
    const heroImageColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'etablissement' AND column_name = 'heroImage';
    `);

    // Add heroImage column if it doesn't exist
    if (heroImageColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "etablissement" ADD COLUMN "heroImage" character varying;
      `);
      console.log('Added heroImage column to etablissement table');
    } else {
      console.log('heroImage column already exists in etablissement table');
    }

    // Check if galleryImages column exists in etablissement table
    const galleryImagesColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'etablissement' AND column_name = 'galleryImages';
    `);

    // Add galleryImages column if it doesn't exist
    if (galleryImagesColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "etablissement" ADD COLUMN "galleryImages" text[];
      `);
      console.log('Added galleryImages column to etablissement table');
    } else {
      console.log('galleryImages column already exists in etablissement table');
    }

    // Check if contactEmail column exists in etablissement table
    const contactEmailColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'etablissement' AND column_name = 'contactEmail';
    `);

    // Add contactEmail column if it doesn't exist
    if (contactEmailColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "etablissement" ADD COLUMN "contactEmail" character varying;
      `);
      console.log('Added contactEmail column to etablissement table');
    } else {
      console.log('contactEmail column already exists in etablissement table');
    }

    // Check if contactPhone column exists in etablissement table
    const contactPhoneColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'etablissement' AND column_name = 'contactPhone';
    `);

    // Add contactPhone column if it doesn't exist
    if (contactPhoneColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "etablissement" ADD COLUMN "contactPhone" character varying;
      `);
      console.log('Added contactPhone column to etablissement table');
    } else {
      console.log('contactPhone column already exists in etablissement table');
    }

    // Check if socialLinks column exists in etablissement table
    const socialLinksColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'etablissement' AND column_name = 'socialLinks';
    `);

    // Add socialLinks column if it doesn't exist
    if (socialLinksColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "etablissement" ADD COLUMN "socialLinks" jsonb DEFAULT '{}';
      `);
      console.log('Added socialLinks column to etablissement table');
    } else {
      console.log('socialLinks column already exists in etablissement table');
    }

    // Check if stats column exists in etablissement table
    const statsColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'etablissement' AND column_name = 'stats';
    `);

    // Add stats column if it doesn't exist
    if (statsColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "etablissement" ADD COLUMN "stats" jsonb DEFAULT '{}';
      `);
      console.log('Added stats column to etablissement table');
    } else {
      console.log('stats column already exists in etablissement table');
    }

    // Check if services column exists in etablissement table
    const servicesColumnExists = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'etablissement' AND column_name = 'services';
    `);

    // Add services column if it doesn't exist
    if (servicesColumnExists.rows.length === 0) {
      await client.query(`
        ALTER TABLE "etablissement" ADD COLUMN "services" text[];
      `);
      console.log('Added services column to etablissement table');
    } else {
      console.log('services column already exists in etablissement table');
    }

    console.log('Comprehensive migration completed successfully');
  } catch (error) {
    console.error('Error during comprehensive migration:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

// Run the migration
runComprehensiveMigration();
