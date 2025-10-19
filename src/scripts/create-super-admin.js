/**
 * Create Super Admin Script
 *
 * This script creates a super admin user directly using SQL
 */

const { Client } = require('pg');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

async function createSuperAdmin() {
  console.log('Creating super admin...');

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

    // Check the valid role enum values
    const roleEnumResult = await client.query(`
      SELECT enum_range(NULL::user_role_enum);
    `);
    console.log('Valid role values:', roleEnumResult.rows[0].enum_range);

    // Determine the correct role value for super admin
    let superAdminRole = 'SuperAdmin';
    console.log('Using role value:', superAdminRole);

    // Check if super admin exists
    const superAdminResult = await client.query(
      `SELECT * FROM "user" WHERE "role" = $1 LIMIT 1`,
      [superAdminRole]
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
          superAdminRole,
          true,
          'SuperAdmin',
          'https://ui-avatars.com/api/?name=Super+Admin&background=random',
          'm'
        ]
      );

      // Insert super admin profile
      await client.query(
        `INSERT INTO "super_admin_profile" ("userId", "createdBy", "updatedBy") VALUES ($1, $2, $3)`,
        [userId, userId, userId]
      );

      console.log('Default super admin created');
      console.log('Email: admin@jeridschool.com');
      console.log('Password: Admin@123');
      console.log('IMPORTANT: Change this password immediately after first login!');
    } else {
      console.log('Super admin already exists, skipping creation');
    }

    console.log('Super admin creation completed successfully');
  } catch (error) {
    console.error('Error creating super admin:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

// Run the creation
createSuperAdmin();
