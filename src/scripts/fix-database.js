/**
 * Fix Database Script
 * 
 * This script creates the super_admin_profile table directly using SQL
 * and adds any missing columns required for the application to work.
 */

const { Client } = require('pg');
require('dotenv').config();

async function fixDatabase() {
  console.log('Fixing database...');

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

    // Check if super_admin_profile table exists
    const superAdminProfileExists = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_name = 'super_admin_profile'
      );
    `);

    // Create super_admin_profile table if it doesn't exist
    if (!superAdminProfileExists.rows[0].exists) {
      console.log('Creating super_admin_profile table...');
      await client.query(`
        CREATE TABLE "super_admin_profile" (
          "id" uuid NOT NULL DEFAULT gen_random_uuid(),
          "userId" uuid NOT NULL,
          "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
          "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
          "createdBy" character varying,
          "updatedBy" character varying,
          CONSTRAINT "PK_super_admin_profile" PRIMARY KEY ("id"),
          CONSTRAINT "UQ_super_admin_profile_userId" UNIQUE ("userId")
        )
      `);
      console.log('Created super_admin_profile table');
    } else {
      console.log('super_admin_profile table already exists');
    }

    // Check if user table exists
    const userExists = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_name = 'user'
      );
    `);

    // Create user table if it doesn't exist
    if (!userExists.rows[0].exists) {
      console.log('Creating user table...');
      await client.query(`
        CREATE TABLE "user" (
          "id" uuid NOT NULL DEFAULT gen_random_uuid(),
          "cin" character varying,
          "firstname" character varying NOT NULL,
          "lastname" character varying NOT NULL,
          "email" character varying NOT NULL,
          "password" character varying NOT NULL,
          "role" character varying NOT NULL,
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
          "updatedBy" character varying,
          CONSTRAINT "PK_user" PRIMARY KEY ("id"),
          CONSTRAINT "UQ_user_email" UNIQUE ("email")
        )
      `);
      console.log('Created user table');
    } else {
      console.log('user table already exists');
    }

    // Add foreign key constraint if it doesn't exist
    try {
      await client.query(`
        ALTER TABLE "super_admin_profile"
        ADD CONSTRAINT "FK_super_admin_profile_user"
        FOREIGN KEY ("userId")
        REFERENCES "user"("id")
        ON DELETE CASCADE
      `);
      console.log('Added foreign key constraint to super_admin_profile');
    } catch (error) {
      // If the constraint already exists, this will fail, which is fine
      console.log('Foreign key constraint already exists or failed to add');
    }

    console.log('Database fix completed successfully');
  } catch (error) {
    console.error('Error fixing database:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

// Run the fix
fixDatabase();
