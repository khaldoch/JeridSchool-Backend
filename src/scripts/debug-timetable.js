const { Client } = require('pg');
require('dotenv').config();

async function debugTimetable() {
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

    // Check timetable table structure
    console.log('Checking timetable table structure...');
    const tableStructure = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'timetable'
      ORDER BY ordinal_position;
    `);

    console.log('Timetable table structure:');
    tableStructure.rows.forEach(column => {
      console.log(`${column.column_name} (${column.data_type}) ${column.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
    });

    // Get all timetables
    const etablissementId = '02aecd60-c384-46a9-a7ca-8d41fefb9a59'; // Your establishment ID
    console.log(`\nFetching timetables for establishment ${etablissementId}...`);
    const timetables = await client.query(`
      SELECT id, "etablissementId", "createdAt", "updatedAt", "createdBy", "updatedBy", "isActive"
      FROM "timetable"
      WHERE "etablissementId" = $1
    `, [etablissementId]);

    if (timetables.rows.length === 0) {
      console.log('No timetables found for this establishment');
    } else {
      console.log(`Found ${timetables.rows.length} timetable(s):`);
      
      for (const timetable of timetables.rows) {
        console.log(`\nTimetable ID: ${timetable.id}`);
        console.log(`Establishment ID: ${timetable.etablissementId}`);
        console.log(`Created At: ${timetable.createdAt}`);
        console.log(`Updated At: ${timetable.updatedAt}`);
        console.log(`Created By: ${timetable.createdBy}`);
        console.log(`Updated By: ${timetable.updatedBy}`);
        console.log(`Is Active: ${timetable.isActive}`);
        
        // Get the data and inputData
        const timetableData = await client.query(`
          SELECT data, "inputData", description, "academicYear"
          FROM "timetable"
          WHERE id = $1
        `, [timetable.id]);
        
        if (timetableData.rows.length > 0) {
          const { data, inputData, description, academicYear } = timetableData.rows[0];
          console.log(`Description: ${description}`);
          console.log(`Academic Year: ${academicYear}`);
          console.log(`Has data: ${!!data}`);
          console.log(`Has inputData: ${!!inputData}`);
          
          if (data) {
            console.log('\nData structure:');
            if (typeof data === 'object') {
              const keys = Object.keys(data);
              console.log(`Keys: ${keys.join(', ')}`);
              
              if (data.scheduleData && Array.isArray(data.scheduleData)) {
                console.log(`scheduleData has ${data.scheduleData.length} items`);
                
                if (data.scheduleData.length > 0) {
                  const firstClass = data.scheduleData[0];
                  console.log(`First class: ${firstClass.class}`);
                  
                  // Log the days that have data
                  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
                  days.forEach(day => {
                    if (firstClass[day] && Array.isArray(firstClass[day])) {
                      console.log(`${day}: ${firstClass[day].length} sessions`);
                    }
                  });
                }
              }
            }
          }
        }
      }
    }

    console.log('\nTimetable debugging completed');
  } catch (error) {
    console.error('Error debugging timetable:', error);
  } finally {
    await client.end();
    console.log('Disconnected from database');
  }
}

debugTimetable();
