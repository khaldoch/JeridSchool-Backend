const { Client } = require('pg');
require('dotenv').config();

async function createActivityLogTable() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USERNAME || 'jerid_admin',
    password: process.env.DB_PASSWORD || 'jerid_password',
    database: process.env.DB_NAME || 'jerid_school_db',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false, sslmode: 'require' } : false,
  });

  try {
    await client.connect();
    console.log('Connected to database');

    // Check if activity_type_enum exists
    const activityTypeEnumCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM pg_type
        WHERE typname = 'activity_type_enum'
      );
    `);

    if (!activityTypeEnumCheck.rows[0].exists) {
      // Create activity_type_enum
      await client.query(`
        CREATE TYPE "activity_type_enum" AS ENUM (
          'student',
          'teacher',
          'parent',
          'class',
          'subject',
          'admin',
          'grade',
          'classroom'
        );
      `);
      console.log('Created activity_type_enum');
    } else {
      console.log('activity_type_enum already exists');
    }

    const actionTypeEnumCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM pg_type
        WHERE typname = 'action_type_enum'
      );
    `);

    if (!actionTypeEnumCheck.rows[0].exists) {
      // Create action_type_enum
      await client.query(`
        CREATE TYPE "action_type_enum" AS ENUM (
          'create',
          'update',
          'delete'
        );
      `);
      console.log('Created action_type_enum');
    } else {
      console.log('action_type_enum already exists');
    }

    // Check if activity_log table exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'activity_log'
      );
    `);

    if (!tableCheck.rows[0].exists) {
      // Create the activity_log table
      await client.query(`
        CREATE TABLE "activity_log" (
          "id" uuid NOT NULL DEFAULT gen_random_uuid(),
          "type" "activity_type_enum" NOT NULL,
          "action" "action_type_enum" NOT NULL,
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
      console.log('Created activity_log table');

      // Create indexes
      await client.query(`
        CREATE INDEX "IDX_activity_log_type" ON "activity_log" ("type");
        CREATE INDEX "IDX_activity_log_entityId" ON "activity_log" ("entityId");
        CREATE INDEX "IDX_activity_log_timestamp" ON "activity_log" ("timestamp");
        CREATE INDEX "IDX_activity_log_performedById" ON "activity_log" ("performedById");
        CREATE INDEX "IDX_activity_log_etablissementId" ON "activity_log" ("etablissementId");
      `);
      console.log('Created indexes for activity_log table');
    } else {
      console.log('activity_log table already exists');
    }

    console.log('Successfully created activity_log table and related objects');
  } catch (error) {
    console.error('Error creating activity_log table:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

createActivityLogTable();
