/**
 * Simple Production Database Initialization Script
 *
 * This script initializes the database for production deployment using direct SQL commands.
 * It runs migrations and creates a default super admin user.
 */

const { Client } = require('pg');
const { execSync } = require('child_process');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

async function initProductionDatabase() {
  console.log('Initializing production database...');

  try {
    // Run migrations using TypeORM CLI
    console.log('Running migrations...');
    execSync('npm run migration:prod', { stdio: 'inherit' });
    console.log('Migrations completed');

    // Connect to the database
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

    await client.connect();
    console.log('Connected to database');

    // Check if super admin exists
    const superAdminResult = await client.query(
      `SELECT * FROM "user" WHERE "role" = $1 LIMIT 1`,
      ['SUPER_ADMIN']
    );

    // Create default super admin if none exists
    if (superAdminResult.rows.length === 0) {
      console.log('Creating default super admin...');

      // Generate a secure password
      const salt = await bcrypt.genSalt();
      const hashedPassword = await bcrypt.hash('Admin@123', salt);

      // Insert super admin user
      const userId = uuidv4();
      await client.query(
        `INSERT INTO "user" (
          "id", "firstname", "lastname", "email", "password", "role", "isActive", "type", "avatar", "gender"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          userId,
          'Super',
          'Admin',
          'admin@jeridschool.com',
          hashedPassword,
          'SUPER_ADMIN',
          true,
          'SuperAdmin',
          'https://ui-avatars.com/api/?name=Super+Admin&background=random',
          'm'
        ]
      );

      // Insert super admin profile
      await client.query(
        `INSERT INTO "super_admin_profile" ("userId") VALUES ($1)`,
        [userId]
      );

      console.log('Default super admin created');
      console.log('Email: admin@jeridschool.com');
      console.log('Password: Admin@123');
      console.log('IMPORTANT: Change this password immediately after first login!');
    } else {
      console.log('Super admin already exists, skipping creation');
    }

    console.log('Database initialization completed successfully');
    await client.end();
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
}

// Run the initialization
initProductionDatabase();
