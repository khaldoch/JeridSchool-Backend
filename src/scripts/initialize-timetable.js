const { Client } = require('pg');
require('dotenv').config();

async function initializeTimetable() {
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

    // Check if timetable table exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'timetable'
      );
    `);

    if (!tableCheck.rows[0].exists) {
      console.log('Timetable table does not exist, creating it...');
      
      // Create the timetable table
      await client.query(`
        -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required)
        
        CREATE TABLE "timetable" (
          "id" uuid NOT NULL DEFAULT gen_random_uuid(),
          "data" jsonb,
          "inputData" jsonb,
          "description" character varying,
          "academicYear" character varying,
          "isActive" boolean NOT NULL DEFAULT true,
          "etablissementId" uuid NOT NULL,
          "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
          "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
          "createdBy" character varying,
          "updatedBy" character varying,
          CONSTRAINT "PK_timetable" PRIMARY KEY ("id")
        );
      `);
      
      console.log('Timetable table created successfully');
    } else {
      console.log('Timetable table already exists');
    }

    // Check if there's a timetable for the specified establishment
    const etablissementId = '02aecd60-c384-46a9-a7ca-8d41fefb9a59'; // Your establishment ID
    const timetableCheck = await client.query(`
      SELECT * FROM "timetable" WHERE "etablissementId" = $1
    `, [etablissementId]);

    if (timetableCheck.rows.length === 0) {
      console.log(`No timetable found for establishment ${etablissementId}, creating one...`);
      
      // Create a sample timetable
      const sampleData = {
        scheduleData: [
          {
            class: 'Khaled',
            Monday: [],
            Tuesday: [],
            Wednesday: [],
            Thursday: [],
            Friday: [],
            Saturday: [],
            Sunday: []
          }
        ]
      };
      
      const sampleInputData = {
        timeSlots: {
          Monday: { 
            studyTimes: ['8 => 9', '9 => 10', '10 => 11', '11 => 12', '13 => 14', '14 => 15', '15 => 16', '16 => 17'], 
            restTime: '12 => 13' 
          },
          Tuesday: { 
            studyTimes: ['8 => 9', '9 => 10', '10 => 11', '11 => 12', '13 => 14', '14 => 15', '15 => 16', '16 => 17'], 
            restTime: '12 => 13' 
          },
          Wednesday: { 
            studyTimes: ['8 => 9', '9 => 10', '10 => 11', '11 => 12', '13 => 14', '14 => 15', '15 => 16', '16 => 17'], 
            restTime: '12 => 13' 
          },
          Thursday: { 
            studyTimes: ['8 => 9', '9 => 10', '10 => 11', '11 => 12', '13 => 14', '14 => 15', '15 => 16', '16 => 17'], 
            restTime: '12 => 13' 
          },
          Friday: { 
            studyTimes: ['8 => 9', '9 => 10', '10 => 11', '11 => 12', '13 => 14', '14 => 15', '15 => 16', '16 => 17'], 
            restTime: '12 => 13' 
          }
        },
        salles: [
          { name: 'Room1', type: 'room' },
          { name: 'Room2', type: 'room' }
        ],
        classes: [
          { 
            className: 'Khaled', 
            subjects: [
              { subject: 'Math', hours: 4, teacherID: 'cfa40594-5fc7-45a7-8946-73030dc64357', teacher: 'ahmed ahmed' }
            ] 
          }
        ],
        teachers: [
          {
            teacherId: 'cfa40594-5fc7-45a7-8946-73030dc64357',
            teacherName: 'ahmed ahmed',
            subjects: ['Math'],
            unavailableTimes: {}
          }
        ]
      };
      
      // Insert the timetable
      await client.query(`
        INSERT INTO "timetable" 
        ("data", "inputData", "description", "academicYear", "isActive", "etablissementId", "createdBy", "updatedBy")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [
        JSON.stringify(sampleData),
        JSON.stringify(sampleInputData),
        'Initial Timetable',
        '2024-2025',
        true,
        etablissementId,
        '2babab1b-9db7-4814-981a-a249475eb763', // Your admin user ID
        '2babab1b-9db7-4814-981a-a249475eb763'  // Your admin user ID
      ]);
      
      console.log('Sample timetable created successfully');
    } else {
      console.log(`Found ${timetableCheck.rows.length} timetable(s) for establishment ${etablissementId}`);
      
      // Log the timetable data
      console.log('Timetable ID:', timetableCheck.rows[0].id);
      console.log('Has data:', !!timetableCheck.rows[0].data);
      console.log('Has inputData:', !!timetableCheck.rows[0].inputData);
    }

    console.log('Timetable initialization completed successfully');
  } catch (error) {
    console.error('Error initializing timetable:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

initializeTimetable();
