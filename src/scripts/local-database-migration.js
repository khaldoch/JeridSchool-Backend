/**
 * Local Database Migration Script
 *
 * This script creates ALL necessary tables and adds ALL required columns
 * to fix database issues in one go, using the local database.
 */

const { Client } = require('pg');
require('dotenv').config();

async function runLocalDatabaseMigration() {
  console.log('Running local database migration...');

  // Use local database connection
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'postgres',
    database: 'postgres',
    ssl: false,
  });

  try {
    await client.connect();
    console.log('Connected to local database');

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
        "updatedBy" character varying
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

    console.log('Ensured classroom table exists with all required columns');

    // Create conversation table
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

    // Create conversation_participants junction table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "conversation_participants" (
        "conversation_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        PRIMARY KEY ("conversation_id", "user_id")
      );
    `);

    // Add foreign key constraints if they don't exist
    try {
      await client.query(`
        ALTER TABLE "conversation_participants"
        ADD CONSTRAINT "FK_conversation_participants_conversation"
        FOREIGN KEY ("conversation_id")
        REFERENCES "conversation"("id")
        ON DELETE CASCADE;
      `);
    } catch (error) {
      console.log('FK_conversation_participants_conversation constraint might already exist');
    }

    try {
      await client.query(`
        ALTER TABLE "conversation_participants"
        ADD CONSTRAINT "FK_conversation_participants_user"
        FOREIGN KEY ("user_id")
        REFERENCES "user"("id")
        ON DELETE CASCADE;
      `);
    } catch (error) {
      console.log('FK_conversation_participants_user constraint might already exist');
    }

    console.log('Ensured conversation_participants table exists');

    // Create message table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "message" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "content" text NOT NULL,
        "sender_id" uuid NOT NULL,
        "senderId" uuid NOT NULL,
        "conversation_id" uuid NOT NULL,
        "conversationId" uuid NOT NULL,
        "isRead" boolean DEFAULT false,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now()
      );
    `);

    // Add foreign key constraints if they don't exist
    try {
      await client.query(`
        ALTER TABLE "message"
        ADD CONSTRAINT "FK_message_conversation"
        FOREIGN KEY ("conversation_id")
        REFERENCES "conversation"("id")
        ON DELETE CASCADE;
      `);
    } catch (error) {
      console.log('FK_message_conversation constraint might already exist');
    }

    try {
      await client.query(`
        ALTER TABLE "message"
        ADD CONSTRAINT "FK_message_user"
        FOREIGN KEY ("sender_id")
        REFERENCES "user"("id")
        ON DELETE CASCADE;
      `);
    } catch (error) {
      console.log('FK_message_user constraint might already exist');
    }

    console.log('Ensured message table exists');
    console.log('Local database migration completed successfully');
  } catch (error) {
    console.error('Error during local database migration:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

// Run the migration
runLocalDatabaseMigration();
