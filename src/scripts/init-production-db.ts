/**
 * Production Database Initialization Script
 *
 * This script initializes the database for production deployment.
 * It runs migrations and creates a default super admin user.
 */

import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { Role } from '../auth/enums/role.enum';

// Load environment variables
dotenv.config();

async function initProductionDatabase() {
  console.log('Initializing production database...');

  // Create a new DataSource instance
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'jerid_school',
    // Skip loading entities to avoid metadata errors
    entities: [],
    migrations: [path.join(__dirname, '../database/migrations/*{.ts,.js}')],
    synchronize: false,
    ssl:
      process.env.DB_SSL === 'true'
        ? {
            rejectUnauthorized: false,
            requestCert: true,
          }
        : false,
  });

  try {
    // Initialize the data source
    await dataSource.initialize();
    console.log('Data source initialized');

    // Run migrations
    console.log('Running migrations...');
    await dataSource.runMigrations();
    console.log('Migrations completed');

    // Check if super admin exists
    const superAdminExists = await dataSource.query(
      `SELECT * FROM "user" WHERE "role" = $1 LIMIT 1`,
      [Role.SUPER_ADMIN],
    );

    // Create default super admin if none exists
    if (superAdminExists.length === 0) {
      console.log('Creating default super admin...');

      // Generate a secure password
      const salt = await bcrypt.genSalt();
      const hashedPassword = await bcrypt.hash('Admin@123', salt);

      // Insert super admin user
      const userId = uuidv4();
      await dataSource.query(
        `INSERT INTO "user" (
          "id", "firstname", "lastname", "email", "password", "role", "isActive", "type", "avatar", "gender"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          userId,
          'Super',
          'Admin',
          'admin@jeridschool.com',
          hashedPassword,
          Role.SUPER_ADMIN,
          true,
          'SuperAdmin',
          'https://ui-avatars.com/api/?name=Super+Admin&background=random',
          'm',
        ],
      );

      // Insert super admin profile
      await dataSource.query(
        `INSERT INTO "super_admin_profile" ("userId") VALUES ($1)`,
        [userId],
      );

      console.log('Default super admin created');
      console.log('Email: admin@jeridschool.com');
      console.log('Password: Admin@123');
      console.log(
        'IMPORTANT: Change this password immediately after first login!',
      );
    } else {
      console.log('Super admin already exists, skipping creation');
    }

    console.log('Database initialization completed successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  } finally {
    // Close the connection
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

// Run the initialization
initProductionDatabase();
