# Timetable and Smart Attendance System API Documentation

This document provides comprehensive documentation for the Timetable and Smart Attendance System API endpoints in the NEXT Vision Jerid School Management System.

## Overview

The Timetable System manages class schedules, sessions, and teacher assignments. It provides the foundation for the attendance system and other scheduling-related features.

The Smart Attendance System extends the Timetable System with automatic session status updates, admin capabilities for managing teacher absences, and background processing for efficient status management.

## Key Features

### Timetable System
- Create and manage timetables for educational establishments
- Generate sessions from timetable data
- Track current and upcoming sessions for teachers
- Support for complex scheduling with multiple classes, subjects, and teachers
- Integration with attendance system
- Role-specific timetable views for teachers and students

### Smart Attendance System
- Automatic session status updates based on time (null → ongoing → reported/not_reported)
- Admin capabilities for marking teachers absent and canceling sessions
- Background processing with batch operations and caching
- Session statistics and reporting rate tracking
- Real-time status updates with configurable intervals

## Data Structure

The timetable data is stored in a JSON format with the following structure:

```json
{
  "scheduleData": [
    {
      "class": "Grade 3 B",
      "Friday": [],
      "Monday": [],
      "Sunday": [],
      "Tuesday": [],
      "Saturday": [],
      "Thursday": [
        {
          "time": "11 => 12",
          "salle": "LAB210",
          "group1": null,
          "group2": null,
          "subject": "English",
          "teacher": "Ahmed ahmed",
          "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        }
      ],
      "Wednesday": [
        {
          "time": "10 => 11",
          "salle": "LAB210",
          "group1": null,
          "group2": null,
          "subject": "English",
          "teacher": "Ahmed ahmed",
          "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        }
      ]
    }
  ]
}
```

**Important Note**: The system now prioritizes `teacherID` over `teacher` name. Always provide valid UUID teacher IDs in the timetable data.

## API Endpoints

### 1. Create Timetable

Creates a new timetable for an establishment.

```http
POST /timetable
Authorization: Bearer <token>
Content-Type: application/json

{
  "data": {
    "scheduleData": [
      {
        "class": "Grade 3 B",
        "Thursday": [
          {
            "time": "11 => 12",
            "salle": "LAB210",
            "subject": "English",
            "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
          }
        ],
        "Wednesday": [
          {
            "time": "10 => 11",
            "salle": "LAB210",
            "subject": "English",
            "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
          }
        ]
      }
    ]
  },
  "description": "School Year 2023-2024 Timetable",
  "academicYear": "2023-2024",
  "isActive": true
}
```

### 2. Get Timetable by ID

Retrieves a specific timetable by its ID.

```http
GET /timetable/:id
Authorization: Bearer <token>
```

### 3. Get Timetable for Current Establishment

Retrieves the timetable for the user's current establishment.

```http
GET /timetable/etablissement
Authorization: Bearer <token>
```

### 4. Get Timetable for Teacher

Retrieves the timetable filtered for the logged-in teacher.

```http
GET /timetable/teacher
Authorization: Bearer <token>
```

### 5. Get Timetable for Specific Teacher by ID

Retrieves the timetable filtered for a specific teacher by their ID. This endpoint is accessible by admins, super admins, and teachers (who can only view their own timetable).

```http
GET /timetable/teacher/:id
Authorization: Bearer <token>
```

### 6. Get Timetable for Student

Retrieves the timetable filtered for the logged-in student's class.

```http
GET /timetable/student?className=Grade%203%20B
Authorization: Bearer <token>
```

### 7. Update Timetable

Updates an existing timetable.

```http
PATCH /timetable/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "data": {
    "scheduleData": [
      {
        "class": "Grade 3 B",
        "Thursday": [
          {
            "time": "11 => 12",
            "salle": "LAB210",
            "subject": "English",
            "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
          }
        ],
        "Wednesday": [
          {
            "time": "10 => 11",
            "salle": "LAB210",
            "subject": "English",
            "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
          }
        ]
      }
    ]
  },
  "description": "Updated School Year 2023-2024 Timetable",
  "isActive": true
}
```

### 8. Delete Timetable

Deletes a timetable (admin only).

```http
DELETE /timetable/:id
Authorization: Bearer <token>
```

### 9. Get Students for a Class

Retrieves the list of students in a specific class.

```http
GET /timetable/class-students/:className
Authorization: Bearer <token>
```

## Session Management

Sessions are specific instances of timetable entries on particular dates.

### 1. Create Session

Creates a new session.

```http
POST /sessions
Authorization: Bearer <token>
Content-Type: application/json

{
  "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
  "className": "Grade 3 B",
  "subjectName": "English",
  "day": "Thursday",
  "timeSlot": "11 => 12",
  "date": "2023-11-23"
}
```

### 2. Get All Sessions for Teacher

Retrieves all sessions for the logged-in teacher.

```http
GET /sessions
Authorization: Bearer <token>
```

### 3. Get Sessions by Status

Retrieves sessions with a specific status.

```http
GET /sessions/status/:status
Authorization: Bearer <token>
```

### 4. Get Current Session for Teacher

Retrieves the current active session for the logged-in teacher.

```http
GET /sessions/current
Authorization: Bearer <token>
```

### 5. Get Sessions for Teacher by Date

Retrieves sessions for the logged-in teacher on a specific date.

```http
GET /sessions/date/:date
Authorization: Bearer <token>
```

### 6. Get Sessions for Teacher by Date Range

Retrieves sessions for the logged-in teacher within a date range.

```http
GET /sessions/date-range?startDate=2023-11-01&endDate=2023-11-30
Authorization: Bearer <token>
```

### 7. Get Sessions for Student

Retrieves sessions for the logged-in student's class.

```http
GET /sessions/student?classId=550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer <token>
```

### 8. Get Sessions for Student by Date

Retrieves sessions for the logged-in student's class on a specific date.

```http
GET /sessions/student?classId=550e8400-e29b-41d4-a716-446655440000&date=2023-11-20
Authorization: Bearer <token>
```

### 9. Get Sessions for Class

Retrieves sessions for a specific class.

```http
GET /sessions/class/:classId
Authorization: Bearer <token>
```

### 10. Get Sessions for Class by Date Range

Retrieves sessions for a specific class within a date range.

```http
GET /sessions/class/:classId/date-range?startDate=2023-11-01&endDate=2023-11-30
Authorization: Bearer <token>
```

### 11. Update Session

Updates an existing session.

```http
PATCH /sessions/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "reported",
  "notes": "All students present"
}
```

### 12. Delete Session

Deletes a session (admin only).

```http
DELETE /sessions/:id
Authorization: Bearer <token>
```

## Session Generation

### 1. Generate Sessions for Current Teacher

Generates sessions for the currently logged-in teacher based on the timetable.

```http
POST /sessions/generate-for-teacher
Authorization: Bearer <token>
Content-Type: application/json

{
  "startDate": "2023-11-01",
  "endDate": "2023-11-30"
}
```

### 2. Generate Sessions for All Teachers

Generates sessions for all teachers based on the timetable.

```http
POST /sessions/generate
Authorization: Bearer <token>
Content-Type: application/json

{
  "timetableId": "550e8400-e29b-41d4-a716-446655440000",
  "startDate": "2023-11-01",
  "endDate": "2023-11-30"
}
```

## Current Session Detection

### Get Current Active Session

Retrieves the current active session for the logged-in teacher based on the current time and day.

```http
GET /current-session
Authorization: Bearer <token>
```

## Teacher ID Usage

The system now prioritizes teacher IDs over names for all operations:

1. When creating or updating timetable data, always provide valid UUID teacher IDs in the `teacherID` field.

2. The system will use the teacher ID to look up the teacher's name for display purposes.

3. If a teacher ID is not provided or is invalid, the system will attempt to find the teacher by name only as a fallback if explicitly configured to do so.

4. For session generation and management, teacher IDs are used to associate sessions with teachers.

## Integration with Attendance System

The timetable system is tightly integrated with the attendance system:

1. Sessions generated from the timetable can be used to record attendance.

2. The current session detection feature allows teachers to quickly access the current class for attendance taking.

3. Attendance records can be linked to timetable entries and sessions.

## Establishment Security

All endpoints respect the establishment ID of the user making the request. Users can only access data from their own establishment.

## Security and Access Control

The timetable system implements role-based access control:

1. **Administrators**:
   - Can create, update, and delete timetables
   - Can generate sessions for all teachers
   - Can view all sessions

2. **Teachers**:
   - Can view timetables
   - Can generate sessions for themselves
   - Can view and update their own sessions
   - Can access their current active session

3. **Students**:
   - Can view timetables filtered for their class
   - Can view sessions for their class

4. **Parents**:
   - Can view timetables relevant to their children
   - Can view sessions for their children's classes

## Best Practices

1. **Teacher IDs**: Always use valid UUID teacher IDs in the timetable data.

2. **Session Generation**: Generate sessions for specific date ranges rather than the entire academic year to improve performance.

3. **Current Session**: Use the current session endpoint for real-time attendance taking.

4. **Timetable Structure**: Follow the provided JSON structure for timetable data to ensure compatibility with the system.

5. **Establishment Security**: Always include the establishment ID in queries to ensure data security.

## Smart Attendance System

The Smart Attendance System extends the Timetable System with automatic session status management and advanced admin capabilities.

### Session Status Lifecycle

Sessions in the Smart Attendance System follow a specific status lifecycle:

1. **null** - Initial state when a session is created
2. **ongoing** - Automatically set when the session's time slot is currently active
3. **reported** - Set when attendance is submitted for the session
4. **not_reported** - Automatically set when the session's time slot has passed without attendance being submitted
5. **canceled** - Set when a session is canceled, typically due to teacher absence

### Admin-Specific Endpoints

#### 1. Get All Sessions with Pagination

Retrieves all sessions with pagination and filtering options.

```http
GET /admin/sessions?page=0&limit=10&status=reported&teacherId=123&date=2025-05-20
Authorization: Bearer <token>
```

#### 2. Mark Teacher Absent for Date

Marks a teacher as absent for a specific date and cancels all their sessions.

```http
POST /admin/sessions/teacher/:teacherId/absent
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Sick leave",
  "date": "2025-05-20"
}
```

#### 3. Get Session Statistics

Retrieves statistics about sessions.

```http
GET /admin/sessions/statistics?startDate=2025-05-01&endDate=2025-05-31
Authorization: Bearer <token>
```

#### 4. Manually Trigger Session Status Updates

Manually triggers the background process to update session statuses.

```http
POST /admin/sessions/update-statuses
Authorization: Bearer <token>
```

### Background Processing

The Smart Attendance System includes scheduled tasks that automatically update session statuses:

1. **Regular Status Updates**: Runs every 5 minutes to update session statuses based on the current time
2. **Next Day Preparation**: Runs at midnight to prepare sessions for the next day

### Configuration

The Smart Attendance System can be configured through environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| SESSION_UPDATE_INTERVAL_MINUTES | Interval between session status updates | 5 |
| SESSION_UPDATE_BATCH_SIZE | Number of sessions to process in a single batch | 100 |
| SESSION_MAX_CONCURRENT_BATCHES | Maximum number of concurrent batches | 3 |
| SESSION_ENABLE_CACHING | Whether to enable caching | true |
| SESSION_CACHE_TTL_MINUTES | Time-to-live for cached session status | 10 |
| SESSION_LOG_PERFORMANCE_METRICS | Whether to log detailed performance metrics | false |
| SESSION_BATCH_TIMEOUT_SECONDS | Maximum time to wait for a batch to complete | 30 |
| SESSION_MAX_RETRIES | Number of retries for failed operations | 3 |
| SESSION_RETRY_DELAY_MS | Delay between retries | 1000 |

### Detailed Documentation

For more detailed API documentation specific to the Smart Attendance System, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).
