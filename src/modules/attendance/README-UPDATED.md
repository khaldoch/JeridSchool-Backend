# Attendance System API Documentation

The Attendance module provides functionality for tracking and managing student attendance within the NEXT Vision Jerid School Management System.

## Overview

The Attendance System allows teachers to record and track student attendance for classes. It integrates with the Timetable module to provide a seamless experience for managing attendance records.

## Features

- Record and track student attendance for each timetable entry
- Support for multiple attendance statuses: present, absent, late, left_early
- Individual and bulk attendance recording
- Session-based attendance recording
- Attendance reporting by student, class, date range, and status
- Role-based access control (teachers record, parents/students view)
- Integration with timetable and session management

## Key Components

### Entities

- `Attendance`: Stores attendance records with links to students and timetable entries

### DTOs

- `CreateAttendanceDto`: For creating individual attendance records
- `UpdateAttendanceDto`: For updating existing attendance records
- `BulkCreateAttendanceDto`: For creating multiple attendance records at once
- `SessionAttendanceDto`: For creating attendance records for a session
- `SessionAttendanceWithSessionDto`: For creating attendance records with a session ID

## API Endpoints

### Attendance Endpoints

#### 1. Create Attendance Record

Creates a single attendance record for a student.

```http
POST /attendance
Authorization: Bearer <token>
Content-Type: application/json

{
  "studentId": "123e4567-e89b-12d3-a456-426614174000",
  "timetableEntryId": "550e8400-e29b-41d4-a716-446655440000",
  "date": "2023-11-20",
  "status": "present",
  "notes": "Arrived on time"
}
```

#### 2. Create Bulk Attendance Records

Creates multiple attendance records at once.

```http
POST /attendance/bulk
Authorization: Bearer <token>
Content-Type: application/json

{
  "records": [
    {
      "studentId": "123e4567-e89b-12d3-a456-426614174000",
      "timetableEntryId": "550e8400-e29b-41d4-a716-446655440000",
      "date": "2023-11-20",
      "status": "present",
      "notes": "Arrived on time"
    },
    {
      "studentId": "234e4567-e89b-12d3-a456-426614174000",
      "timetableEntryId": "550e8400-e29b-41d4-a716-446655440000",
      "date": "2023-11-20",
      "status": "absent",
      "notes": "Sick leave"
    }
  ]
}
```

#### 3. Create Session Attendance

Creates attendance records for all students in a session.

```http
POST /attendance/session
Authorization: Bearer <token>
Content-Type: application/json

{
  "className": "Grade 3 B",
  "subject": "English",
  "day": "Thursday",
  "timeSlot": "11 => 12",
  "date": "2023-11-23",
  "records": [
    {
      "studentId": "123e4567-e89b-12d3-a456-426614174000",
      "status": "present",
      "notes": ""
    },
    {
      "studentId": "234e4567-e89b-12d3-a456-426614174000",
      "status": "absent",
      "notes": "Sick leave"
    }
  ]
}
```

#### 4. Create Session Attendance with Session ID

Creates attendance records for all students in a session using an existing session ID.

```http
POST /attendance/session-with-session
Authorization: Bearer <token>
Content-Type: application/json

{
  "sessionId": "423e4567-e89b-12d3-a456-426614174000",
  "className": "Grade 3 B",
  "subject": "English",
  "day": "Thursday",
  "timeSlot": "11 => 12",
  "date": "2023-11-23",
  "records": [
    {
      "studentId": "123e4567-e89b-12d3-a456-426614174000",
      "status": "present",
      "notes": ""
    },
    {
      "studentId": "234e4567-e89b-12d3-a456-426614174000",
      "status": "absent",
      "notes": "Sick leave"
    }
  ]
}
```

#### 5. Get All Attendance Records

Retrieves all attendance records (admin only).

```http
GET /attendance
Authorization: Bearer <token>
```

#### 6. Get Attendance Record by ID

Retrieves a specific attendance record by its ID.

```http
GET /attendance/:id
Authorization: Bearer <token>
```

#### 7. Get Attendance Records by Timetable Entry

Retrieves attendance records for a specific timetable entry.

```http
GET /attendance/timetable/:timetableEntryId?date=2023-11-20
Authorization: Bearer <token>
```

#### 8. Get Attendance Records by Student

Retrieves attendance records for a specific student.

```http
GET /attendance/student/:studentId?startDate=2023-11-01&endDate=2023-11-30&status=absent
Authorization: Bearer <token>
```

#### 9. Get Student Attendance Report

Retrieves a comprehensive attendance report for a student.

```http
GET /attendance/report/student/:studentId?startDate=2023-11-01&endDate=2023-11-30
Authorization: Bearer <token>
```

#### 10. Get Attendance Records by Session

Retrieves attendance records grouped by session.

```http
GET /attendance/by-session?date=2023-11-20&etablissementId=523e4567-e89b-12d3-a456-426614174000
Authorization: Bearer <token>
```

#### 11. Update Attendance Record

Updates an existing attendance record.

```http
PATCH /attendance/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "late",
  "notes": "Arrived 15 minutes late"
}
```

#### 12. Delete Attendance Record

Deletes an attendance record (admin only).

```http
DELETE /attendance/:id
Authorization: Bearer <token>
```

### Timetable Endpoints

#### 1. Get Timetable for Teacher

Retrieves the timetable filtered for the logged-in teacher.

```http
GET /timetable/teacher
Authorization: Bearer <token>
```

#### 2. Get Timetable for Student

Retrieves the timetable filtered for the logged-in student's class.

```http
GET /timetable/student?className=Grade%203%20B
Authorization: Bearer <token>
```

### Session Endpoints

#### 1. Get Sessions for Teacher

Retrieves all sessions for the logged-in teacher.

```http
GET /sessions
Authorization: Bearer <token>
```

#### 2. Get Current Session for Teacher

Retrieves the current active session for the logged-in teacher.

```http
GET /sessions/current
Authorization: Bearer <token>
```

#### 3. Get Sessions for Teacher by Date

Retrieves sessions for the logged-in teacher on a specific date.

```http
GET /sessions/date/2023-11-20
Authorization: Bearer <token>
```

#### 4. Get Sessions for Teacher by Date Range

Retrieves sessions for the logged-in teacher within a date range.

```http
GET /sessions/date-range?startDate=2023-11-01&endDate=2023-11-30
Authorization: Bearer <token>
```

#### 5. Get Sessions for Student

Retrieves sessions for the logged-in student's class.

```http
GET /sessions/student?classId=550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer <token>
```

#### 6. Get Sessions for Student by Date

Retrieves sessions for the logged-in student's class on a specific date.

```http
GET /sessions/student?classId=550e8400-e29b-41d4-a716-446655440000&date=2023-11-20
Authorization: Bearer <token>
```

#### 7. Get Sessions for Class

Retrieves sessions for a specific class.

```http
GET /sessions/class/550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer <token>
```

#### 8. Get Sessions for Class by Date Range

Retrieves sessions for a specific class within a date range.

```http
GET /sessions/class/550e8400-e29b-41d4-a716-446655440000/date-range?startDate=2023-11-01&endDate=2023-11-30
Authorization: Bearer <token>
```

## Attendance Statuses

The system supports the following attendance statuses:

- `present`: Student is present in class
- `absent`: Student is absent from class
- `late`: Student arrived late to class
- `left_early`: Student left class early

## Integration with Timetable and Sessions

The attendance system is tightly integrated with the timetable and session modules:

1. **Timetable Entries**: Each attendance record can be linked to a timetable entry, which defines the class, subject, day, and time slot.

2. **Sessions**: Sessions are specific instances of timetable entries on particular dates. They represent the actual class meetings. Attendance records can be created for specific sessions.

3. **Teacher IDs**: The system now uses teacher IDs instead of names for all operations. Each session is associated with a teacher by their ID.

## Security and Access Control

The attendance system implements role-based access control:

1. **Teachers**:
   - Can create and update attendance records for their classes
   - Can view attendance records for students in their classes
   - Can generate attendance reports for their classes
   - Can access their timetable and sessions

2. **Administrators**:
   - Have full access to all attendance records
   - Can delete attendance records
   - Can view attendance reports for all students and classes
   - Can manage timetables and sessions

3. **Parents**:
   - Can view attendance records and reports for their own children
   - Cannot modify attendance records

4. **Students**:
   - Can view their own attendance records and reports
   - Can view their timetable and sessions
   - Cannot modify attendance records

## Establishment Security

All endpoints respect the establishment ID of the user making the request. Users can only access data from their own establishment.

## Best Practices

1. **Bulk Operations**: Use bulk endpoints when recording attendance for multiple students to reduce API calls.

2. **Date Ranges**: When querying attendance records, provide date ranges to limit the amount of data returned.

3. **Session-Based Attendance**: Use session-based attendance endpoints for the most efficient workflow.

4. **Teacher IDs**: Always use teacher IDs instead of names for all operations to ensure accurate data.

5. **Establishment Security**: Always include the establishment ID in queries to ensure data security.
