# Testing the Attendance Module

This document explains how to test the new attendance module functionality.

## Setup Steps

1. Run database migrations to create the attendance table:
   ```
   npm run typeorm migration:run
   ```

   If you encounter any issues with the migration command, you can manually execute the SQL:
   ```sql
   CREATE TYPE attendance_status_enum AS ENUM ('present', 'absent', 'late');

   CREATE TABLE attendance (
     id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
     "studentId" uuid NOT NULL,
     "timetableEntryId" uuid NOT NULL,
     date date NOT NULL,
     status attendance_status_enum NOT NULL DEFAULT 'present',
     notes text,
     "createdAt" timestamp DEFAULT now(),
     "updatedAt" timestamp DEFAULT now(),
     "createdBy" uuid,
     "updatedBy" uuid,
     CONSTRAINT "FK_ATTENDANCE_STUDENT" FOREIGN KEY ("studentId") REFERENCES student(id) ON DELETE CASCADE
   );

   CREATE INDEX "IDX_ATTENDANCE_STUDENT" ON attendance ("studentId");
   CREATE INDEX "IDX_ATTENDANCE_TIMETABLE" ON attendance ("timetableEntryId");
   CREATE INDEX "IDX_ATTENDANCE_DATE" ON attendance (date);
   ```

2. Run the test script:
   ```
   npm run start:dev -- --entryFile=src/test-attendance-data.ts
   ```

   This script will:
   - Fetch real students from your database
   - Fetch a timetable entry
   - Create sample attendance records
   - Generate attendance reports

## REST API Testing

You can test the REST API endpoints using tools like Postman or cURL:

### Record Attendance (Teacher Role)

```
POST /attendance/bulk
Content-Type: application/json
Authorization: Bearer <token>

{
  "timetableEntryId": "<timetable-id>",
  "date": "2023-11-01",
  "records": [
    {
      "studentId": "<student-id-1>",
      "attendance": {
        "status": "present",
        "notes": "Participated actively"
      }
    },
    {
      "studentId": "<student-id-2>",
      "attendance": {
        "status": "absent",
        "notes": "Sick leave"
      }
    }
  ]
}
```

### Get Student Attendance Report

```
GET /attendance/report/student/<student-id>?startDate=2023-11-01&endDate=2023-11-30
Authorization: Bearer <token>
```

## Key Security Features

The module includes enhanced security to ensure:

1. Parents can only view attendance for their own children
2. Students can only view their own attendance records
3. Teachers can view/modify attendance for their classes
4. Admins have full access to all attendance data

## Integration with Timetable

The attendance records are linked to timetable entries, enabling:

1. Teachers to record attendance for specific class sessions
2. Reports based on timetable schedules
3. Tracking attendance both by day and by class session 