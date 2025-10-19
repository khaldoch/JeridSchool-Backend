import * as pg from 'pg';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function addColumns() {
  // Create a new client
  const client = new pg.Client({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl:
      process.env.DB_SSL === 'true'
        ? {
            rejectUnauthorized: false,
            requestCert: true,
          }
        : false,
  });

  try {
    // Connect to the database
    await client.connect();
    console.log('Connected to database');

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
    console.log('Address column check completed');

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
    console.log('Phone column check completed');

    console.log('Columns added successfully');
  } catch (error) {
    console.error('Error adding columns:', error);
  } finally {
    // Close the connection
    await client.end();
    console.log('Connection closed');
  }
}

// Run the function
addColumns()
  .then(() => console.log('Script completed'))
  .catch((error) => console.error('Script failed:', error));
