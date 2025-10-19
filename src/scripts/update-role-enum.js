/**
 * Update Role Enum Script
 *
 * This script updates the user_role_enum to include the B2C_Client role.
 * It uses a different approach than the other migration scripts because
 * PostgreSQL doesn't allow adding values to an enum type in a transaction.
 */

const { Client } = require('pg');
require('dotenv').config();

async function updateRoleEnum() {
  console.log('Running update role enum script...');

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

    // Parse the enum values from the string format {value1,value2,...}
    const enumValuesArray = roleEnumValues.replace('{', '').replace('}', '').split(',');
    console.log('Parsed enum values:', enumValuesArray);

    // If B2C_Client is not in the enum, add it
    if (!enumValuesArray.includes('B2C_Client')) {
      console.log('Adding B2C_Client to user_role_enum...');

      // We need to use a multi-step process to add a value to an enum type:
      // 1. Create a new enum type with all the values
      // 2. Update the column to use the new type
      // 3. Drop the old type

      // Start a transaction
      await client.query('BEGIN');

      try {
        // 1. Create a new enum type with all the values including B2C_Client
        await client.query(`
          CREATE TYPE user_role_enum_new AS ENUM (${enumValuesArray.map(v => `'${v}'`).join(', ')}, 'B2C_Client');
        `);
        console.log('Created new enum type with B2C_Client');

        // 2. Update the column to use the new type
        await client.query(`
          ALTER TABLE "user" ALTER COLUMN role TYPE user_role_enum_new USING role::text::user_role_enum_new;
        `);
        console.log('Updated user table to use new enum type');

        // 3. Drop the old type
        await client.query(`
          DROP TYPE user_role_enum;
        `);
        console.log('Dropped old enum type');

        // 4. Rename the new type to the old name
        await client.query(`
          ALTER TYPE user_role_enum_new RENAME TO user_role_enum;
        `);
        console.log('Renamed new enum type to user_role_enum');

        // Commit the transaction
        await client.query('COMMIT');
        console.log('Transaction committed');
      } catch (error) {
        // Rollback the transaction if there's an error
        await client.query('ROLLBACK');
        console.error('Error updating enum type, transaction rolled back:', error);
        throw error;
      }

      // Verify the update
      const newRoleEnumResult = await client.query(`
        SELECT enum_range(NULL::user_role_enum);
      `);
      const newRoleEnumValues = newRoleEnumResult.rows[0].enum_range;
      console.log('New role enum values:', newRoleEnumValues);

      // Parse the new enum values
      const newEnumValuesArray = newRoleEnumValues.replace('{', '').replace('}', '').split(',');
      console.log('Parsed new enum values:', newEnumValuesArray);

      if (newEnumValuesArray.includes('B2C_Client')) {
        console.log('Successfully added B2C_Client to user_role_enum');
      } else {
        console.log('Failed to add B2C_Client to user_role_enum');
      }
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

    console.log('Update role enum script completed successfully');
  } catch (error) {
    console.error('Error during update role enum script:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

// Run the script
updateRoleEnum();
