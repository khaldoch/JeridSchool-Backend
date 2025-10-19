const { Client } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config();

async function createTestUser() {
  console.log('Creating test user...');

  const client = new Client({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

  try {
    await client.connect();
    console.log('Connected to database');

    // Check if user already exists
    const userExists = await client.query(
      `SELECT EXISTS(SELECT 1 FROM "user" WHERE email = $1)`,
      ['admin@test.com']
    );

    if (userExists.rows[0].exists) {
      console.log('Test user already exists');
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash('password123', 10);

    // Create test user
    await client.query(`
      INSERT INTO "user" (
        "cin", 
        "firstname", 
        "lastname", 
        "email", 
        "password", 
        "role", 
        "gender", 
        "isActive", 
        "type"
      ) VALUES (
        '12345678', 
        'Test', 
        'Admin', 
        'admin@test.com', 
        $1, 
        'Admin', 
        'Male', 
        true, 
        'Admin'
      )
    `, [hashedPassword]);

    console.log('Test user created successfully');
  } catch (error) {
    console.error('Error creating test user:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

createTestUser();
