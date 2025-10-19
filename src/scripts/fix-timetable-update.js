const { Client } = require('pg');
require('dotenv').config();

async function fixTimetableUpdate() {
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

    // Get the timetable ID for the establishment
    const etablissementId = '02aecd60-c384-46a9-a7ca-8d41fefb9a59'; // Your establishment ID
    const timetableResult = await client.query(`
      SELECT id FROM "timetable" WHERE "etablissementId" = $1
    `, [etablissementId]);

    if (timetableResult.rows.length === 0) {
      console.log('No timetable found for this establishment. Creating one...');
      
      // Create a sample timetable with proper structure
      const sampleData = {
        scheduleData: [
          {
            class: 'Khaled',
            Monday: [
              {
                time: '8 => 9',
                subject: 'Math',
                teacherID: 'cfa40594-5fc7-45a7-8946-73030dc64357',
                teacher: 'ahmed ahmed',
                salle: 'Room1'
              }
            ],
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
      const insertResult = await client.query(`
        INSERT INTO "timetable" 
        ("data", "inputData", "description", "academicYear", "isActive", "etablissementId", "createdBy", "updatedBy")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
      `, [
        JSON.stringify(sampleData),
        JSON.stringify(sampleInputData),
        'Fixed Timetable',
        '2024-2025',
        true,
        etablissementId,
        '2babab1b-9db7-4814-981a-a249475eb763', // Your admin user ID
        '2babab1b-9db7-4814-981a-a249475eb763'  // Your admin user ID
      ]);
      
      console.log('Created new timetable with ID:', insertResult.rows[0].id);
    } else {
      const timetableId = timetableResult.rows[0].id;
      console.log('Found existing timetable with ID:', timetableId);
      
      // Update the existing timetable with proper structure
      const updatedData = {
        scheduleData: [
          {
            class: 'Khaled',
            Monday: [
              {
                time: '8 => 9',
                subject: 'Math',
                teacherID: 'cfa40594-5fc7-45a7-8946-73030dc64357',
                teacher: 'ahmed ahmed',
                salle: 'Room1'
              }
            ],
            Tuesday: [],
            Wednesday: [],
            Thursday: [],
            Friday: [],
            Saturday: [],
            Sunday: []
          }
        ]
      };
      
      const updatedInputData = {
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
      
      // Update the timetable
      await client.query(`
        UPDATE "timetable"
        SET "data" = $1, "inputData" = $2, "updatedAt" = NOW(), "updatedBy" = $3
        WHERE id = $4
      `, [
        JSON.stringify(updatedData),
        JSON.stringify(updatedInputData),
        '2babab1b-9db7-4814-981a-a249475eb763', // Your admin user ID
        timetableId
      ]);
      
      console.log('Updated timetable with proper structure');
    }

    console.log('Timetable fix completed successfully');
  } catch (error) {
    console.error('Error fixing timetable:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

fixTimetableUpdate();
