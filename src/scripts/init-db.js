const { Client } = require('pg');
require('dotenv').config();

async function initDatabase() {
  console.log('Initializing database...');

  const client = new Client({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

  try {
    await client.connect();
    console.log('Connected to database');

    // Create user_role_enum type
    console.log('Creating user_role_enum type...');
    try {
      await client.query(`
        CREATE TYPE user_role_enum AS ENUM (
          'SuperAdmin', 'Admin', 'Teacher', 'Parent', 'Student', 'JeridSchoolAdmin', 'B2C_Client'
        );
      `);
      console.log('Created user_role_enum type');
    } catch (error) {
      if (error.code === '42710') { // Type already exists
        console.log('user_role_enum type already exists');
      } else {
        throw error;
      }
    }

    // Create user table
    console.log('Creating user table...');
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS "user" (
          "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          "cin" character varying NOT NULL,
          "firstname" character varying NOT NULL,
          "lastname" character varying NOT NULL,
          "email" character varying NOT NULL UNIQUE,
          "password" character varying NOT NULL,
          "role" user_role_enum NOT NULL,
          "gender" character varying NOT NULL,
          "birthday" date,
          "isActive" boolean NOT NULL DEFAULT false,
          "avatar" character varying,
          "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
          "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
          "createdBy" character varying,
          "updatedBy" character varying,
          "etablissementId" uuid,
          "type" character varying NOT NULL,
          "userOnboarding" boolean NOT NULL DEFAULT true,
          "address" character varying,
          "phone" character varying
        );
      `);
      console.log('Created user table');
    } catch (error) {
      console.error('Error creating user table:', error.message);
      throw error;
    }

    // gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required)
    try {
      console.log('Using built-in gen_random_uuid() function');
    } catch (error) {
      console.error('Error with UUID setup:', error.message);
    }

    // Create etablissement table
    console.log('Creating etablissement table...');
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS "etablissement" (
          "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          "name" character varying NOT NULL,
          "address" character varying NOT NULL,
          "logo" character varying,
          "isActive" boolean NOT NULL DEFAULT true,
          "superAdminId" uuid,
          "superAdminProfileId" uuid,
          "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
          "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
          "createdBy" character varying,
          "updatedBy" character varying,
          "description" text,
          "heroImage" character varying,
          "galleryImages" text[],
          "contactEmail" character varying,
          "contactPhone" character varying,
          "socialLinks" jsonb,
          "stats" jsonb,
          "cmsContent" jsonb
        );
      `);
      console.log('Created etablissement table');
    } catch (error) {
      console.error('Error creating etablissement table:', error.message);
      throw error;
    }

    // Create foreign key constraint
    try {
      await client.query(`
        ALTER TABLE "user"
        ADD CONSTRAINT "FK_user_etablissement"
        FOREIGN KEY ("etablissementId")
        REFERENCES "etablissement"("id")
        ON DELETE SET NULL;
      `);
      console.log('Added foreign key constraint to user table');
    } catch (error) {
      if (error.code === '42710') { // Constraint already exists
        console.log('Foreign key constraint already exists');
      } else {
        console.error('Error adding foreign key constraint:', error.message);
      }
    }

    console.log('Database initialization completed successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

initDatabase();
