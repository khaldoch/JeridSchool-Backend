/**
 * Script to fix the etablissementId column in the class table
 *
 * This script directly adds the etablissementId column to the class table
 * and sets up the foreign key constraint if they don't exist.
 */

const { Client } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

console.log('Starting script to fix class etablissementId column...');
console.log('Using database:', process.env.DB_NAME);
console.log('Using host:', process.env.DB_HOST);

async function fixClassEtablissementId() {
  console.log('Running fix for class etablissementId column...');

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
        ALTER TABLE "class" ADD COLUMN "etablissementId" uuid;
      `);
      console.log('Added etablissementId column to class table');
    } else {
      console.log('etablissementId column already exists in class table');
    }

    // Add foreign key constraint if it doesn't exist
    const fkExists = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.table_constraints
        WHERE constraint_name = 'FK_class_etablissement'
        AND table_name = 'class'
      );
    `);

    if (!fkExists.rows[0].exists) {
      console.log('Foreign key constraint does not exist, adding it...');
      await client.query(`
        ALTER TABLE "class"
        ADD CONSTRAINT "FK_class_etablissement"
        FOREIGN KEY ("etablissementId")
        REFERENCES "etablissement"("id")
        ON DELETE SET NULL;
      `);
      console.log('Added foreign key constraint to class table');
    } else {
      console.log('Foreign key constraint already exists');
    }

    console.log('Fix completed successfully');
  } catch (error) {
    console.error('Error fixing class etablissementId:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

// Run the fix
fixClassEtablissementId();
