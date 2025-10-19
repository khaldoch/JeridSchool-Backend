/**
 * B2C Client Migration Script
 *
 * This script updates the user_role_enum to include the B2C_Client role
 * and creates the b2c_client_profile table if it doesn't exist.
 */

const { Client } = require('pg');
require('dotenv').config();

async function runB2CClientMigration() {
  console.log('Running B2C Client migration...');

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

    // Check if B2C_Client exists in user_role_enum
    const roleEnumResult = await client.query(`
      SELECT enum_range(NULL::user_role_enum);
    `);
    const roleEnumValues = roleEnumResult.rows[0].enum_range;
    console.log('Current role enum values:', roleEnumValues);

    // If B2C_Client is not in the enum, add it
    if (!roleEnumValues.includes('B2C_Client')) {
      console.log('Adding B2C_Client to user_role_enum...');
      
      // Create a new type with the additional value
      await client.query(`
        ALTER TYPE user_role_enum ADD VALUE 'B2C_Client';
      `);
      console.log('Added B2C_Client to user_role_enum');
    } else {
      console.log('B2C_Client already exists in user_role_enum');
    }

    // Check if b2c_client_profile table exists
    const tableExists = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'b2c_client_profile'
      );
    `);

    if (!tableExists.rows[0].exists) {
      console.log('Creating b2c_client_profile table...');
      
      // Create the b2c_client_profile table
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
      console.log('Created b2c_client_profile table');
    } else {
      console.log('b2c_client_profile table already exists');
    }

    // Update the etablissement table to add the relationship with b2c_client_profile
    const relationExists = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.columns
        WHERE table_name = 'etablissement' AND column_name = 'b2cClientProfiles'
      );
    `);

    if (!relationExists.rows[0].exists) {
      console.log('Ensuring etablissement has relationship with b2c_client_profile...');
      // No need to add a column, as the relationship is defined in the b2c_client_profile table
    }

    console.log('B2C Client migration completed successfully');
  } catch (error) {
    console.error('Error during B2C Client migration:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

// Run the migration
runB2CClientMigration();
