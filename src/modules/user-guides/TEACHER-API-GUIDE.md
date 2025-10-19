# Teacher API Integration Guide

This guide provides detailed information for frontend developers on how to integrate with the Timetable and Attendance System API for teacher-specific functionality.

## Authentication

All API requests require authentication using a JWT token.

```http
Authorization: Bearer <token>
```

## Timetable Endpoints for Teachers

### 1. Get Teacher's Timetable

Retrieves the timetable filtered specifically for the logged-in teacher.

```http
GET /timetable/teacher
Authorization: Bearer <token>
```

**Response:**

```json
{
  "scheduleData": [
    {
      "class": "Grade 3 B",
      "Monday": [
        {
          "time": "09:00 => 10:00",
          "salle": "LAB210",
          "subject": "English",
          "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        }
      ],
      "Tuesday": [],
      "Wednesday": [
        {
          "time": "10:00 => 11:00",
          "salle": "LAB210",
          "subject": "English",
          "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        }
      ],
      "Thursday": [],
      "Friday": [],
      "Saturday": [],
      "Sunday": []
    },
    {
      "class": "Grade 4 A",
      "Monday": [
        {
          "time": "11:00 => 12:00",
          "salle": "LAB211",
          "subject": "English",
          "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        }
      ],
      "Tuesday": [],
      "Wednesday": [],
      "Thursday": [],
      "Friday": [],
      "Saturday": [],
      "Sunday": []
    }
  ]
}
```

## Session Endpoints for Teachers

### 1. Get All Sessions for Teacher

Retrieves all sessions for the logged-in teacher.

```http
GET /sessions
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Ahmed Ahmed",
    "className": "Grade 3 B",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "09:00 => 10:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "ongoing",
    "notes": null
  },
  {
    "id": "234e4567-e89b-12d3-a456-426614174000",
    "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Ahmed Ahmed",
    "className": "Grade 4 A",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "11:00 => 12:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "ongoing",
    "notes": null
  }
]
```

### 2. Get Current Active Session

Retrieves the current active session for the logged-in teacher based on the current time and day.

```http
GET /sessions/current
Authorization: Bearer <token>
```

**Response:**

```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
  "teacherName": "Ahmed Ahmed",
  "className": "Grade 3 B",
  "subjectName": "English",
  "day": "Monday",
  "timeSlot": "09:00 => 10:00",
  "date": "2023-11-20T00:00:00.000Z",
  "status": "ongoing",
  "notes": null
}
```

### 3. Get Sessions by Date

Retrieves sessions for the logged-in teacher on a specific date.

```http
GET /sessions/date/2023-11-20
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Ahmed Ahmed",
    "className": "Grade 3 B",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "09:00 => 10:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "ongoing",
    "notes": null
  },
  {
    "id": "234e4567-e89b-12d3-a456-426614174000",
    "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Ahmed Ahmed",
    "className": "Grade 4 A",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "11:00 => 12:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "ongoing",
    "notes": null
  }
]
```

### 4. Get Sessions by Date Range

Retrieves sessions for the logged-in teacher within a date range.

```http
GET /sessions/date-range?startDate=2023-11-20&endDate=2023-11-24
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Ahmed Ahmed",
    "className": "Grade 3 B",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "09:00 => 10:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "ongoing",
    "notes": null
  },
  {
    "id": "345e4567-e89b-12d3-a456-426614174000",
    "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Ahmed Ahmed",
    "className": "Grade 3 B",
    "subjectName": "English",
    "day": "Wednesday",
    "timeSlot": "10:00 => 11:00",
    "date": "2023-11-22T00:00:00.000Z",
    "status": "ongoing",
    "notes": null
  }
]
```

### 5. Update Session Status

Updates an existing session status and notes.

```http
PATCH /sessions/123e4567-e89b-12d3-a456-426614174000
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "completed",
  "notes": "Covered chapters 1-3"
}
```

**Response:**

```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
  "teacherName": "Ahmed Ahmed",
  "className": "Grade 3 B",
  "subjectName": "English",
  "day": "Monday",
  "timeSlot": "09:00 => 10:00",
  "date": "2023-11-20T00:00:00.000Z",
  "status": "completed",
  "notes": "Covered chapters 1-3",
  "updatedAt": "2023-11-20T10:15:30.000Z"
}
```

### 6. Generate Sessions for Teacher

Generates sessions for the logged-in teacher based on the timetable for a specific date range.

```http
POST /sessions/generate
Authorization: Bearer <token>
Content-Type: application/json

{
  "startDate": "2023-11-20",
  "endDate": "2023-12-20"
}
```

**Response:**

```json
{
  "message": "Successfully generated 24 sessions",
  "sessions": [
    {
      "id": "456e4567-e89b-12d3-a456-426614174000",
      "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
      "teacherName": "Ahmed Ahmed",
      "className": "Grade 3 B",
      "subjectName": "English",
      "day": "Monday",
      "timeSlot": "09:00 => 10:00",
      "date": "2023-11-27T00:00:00.000Z",
      "status": "ongoing",
      "notes": null
    },
    // More sessions...
  ]
}
```

## Attendance Endpoints for Teachers

### 1. Create Session Attendance

Creates attendance records for all students in a session.

```http
POST /attendance/session
Authorization: Bearer <token>
Content-Type: application/json

{
  "className": "Grade 3 B",
  "subject": "English",
  "day": "Monday",
  "timeSlot": "09:00 => 10:00",
  "date": "2023-11-20",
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

**Response:**

```json
[
  {
    "id": "567e4567-e89b-12d3-a456-426614174000",
    "studentId": "123e4567-e89b-12d3-a456-426614174000",
    "className": "Grade 3 B",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "09:00 => 10:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "present",
    "notes": "",
    "createdAt": "2023-11-20T10:15:30.000Z",
    "updatedAt": "2023-11-20T10:15:30.000Z"
  },
  {
    "id": "678e4567-e89b-12d3-a456-426614174000",
    "studentId": "234e4567-e89b-12d3-a456-426614174000",
    "className": "Grade 3 B",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "09:00 => 10:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "absent",
    "notes": "Sick leave",
    "createdAt": "2023-11-20T10:15:30.000Z",
    "updatedAt": "2023-11-20T10:15:30.000Z"
  }
]
```

### 2. Create Session Attendance with Session ID

Creates attendance records for all students in a session using an existing session ID.

```http
POST /attendance/session-with-session
Authorization: Bearer <token>
Content-Type: application/json

{
  "sessionId": "123e4567-e89b-12d3-a456-426614174000",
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

**Response:**

```json
[
  {
    "id": "567e4567-e89b-12d3-a456-426614174000",
    "studentId": "123e4567-e89b-12d3-a456-426614174000",
    "sessionId": "123e4567-e89b-12d3-a456-426614174000",
    "className": "Grade 3 B",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "09:00 => 10:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "present",
    "notes": "",
    "createdAt": "2023-11-20T10:15:30.000Z",
    "updatedAt": "2023-11-20T10:15:30.000Z"
  },
  {
    "id": "678e4567-e89b-12d3-a456-426614174000",
    "studentId": "234e4567-e89b-12d3-a456-426614174000",
    "sessionId": "123e4567-e89b-12d3-a456-426614174000",
    "className": "Grade 3 B",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "09:00 => 10:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "absent",
    "notes": "Sick leave",
    "createdAt": "2023-11-20T10:15:30.000Z",
    "updatedAt": "2023-11-20T10:15:30.000Z"
  }
]
```

### 3. Get Attendance Records by Timetable Entry

Retrieves attendance records for a specific timetable entry.

```http
GET /attendance/timetable/550e8400-e29b-41d4-a716-446655440000?date=2023-11-20
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "id": "567e4567-e89b-12d3-a456-426614174000",
    "studentId": "123e4567-e89b-12d3-a456-426614174000",
    "timetableEntryId": "550e8400-e29b-41d4-a716-446655440000",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "present",
    "notes": "",
    "student": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "firstname": "John",
      "lastname": "Doe",
      "avatar": "https://example.com/avatar.jpg"
    }
  },
  {
    "id": "678e4567-e89b-12d3-a456-426614174000",
    "studentId": "234e4567-e89b-12d3-a456-426614174000",
    "timetableEntryId": "550e8400-e29b-41d4-a716-446655440000",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "absent",
    "notes": "Sick leave",
    "student": {
      "id": "234e4567-e89b-12d3-a456-426614174000",
      "firstname": "Jane",
      "lastname": "Smith",
      "avatar": "https://example.com/avatar2.jpg"
    }
  }
]
```

### 4. Get Student Attendance Report

Retrieves a comprehensive attendance report for a student.

```http
GET /attendance/report/student/123e4567-e89b-12d3-a456-426614174000?startDate=2023-11-01&endDate=2023-11-30
Authorization: Bearer <token>
```

**Response:**

```json
{
  "studentId": "123e4567-e89b-12d3-a456-426614174000",
  "studentName": "John Doe",
  "startDate": "2023-11-01",
  "endDate": "2023-11-30",
  "summary": {
    "total": 20,
    "present": 16,
    "absent": 2,
    "late": 1,
    "left_early": 1,
    "presentPercentage": 80,
    "absentPercentage": 10,
    "latePercentage": 5,
    "leftEarlyPercentage": 5
  },
  "bySubject": [
    {
      "subject": "English",
      "total": 8,
      "present": 6,
      "absent": 1,
      "late": 1,
      "left_early": 0,
      "presentPercentage": 75,
      "absentPercentage": 12.5,
      "latePercentage": 12.5,
      "leftEarlyPercentage": 0
    }
  ],
  "records": [
    {
      "id": "567e4567-e89b-12d3-a456-426614174000",
      "date": "2023-11-20",
      "status": "present",
      "subject": "English",
      "timeSlot": "09:00 => 10:00",
      "notes": ""
    }
  ]
}
```

### 5. Get Students for a Class

Retrieves the list of students in a specific class.

```http
GET /timetable/class-students/Grade%203%20B
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "firstname": "John",
    "lastname": "Doe",
    "avatar": "https://example.com/avatar.jpg",
    "email": "john.doe@example.com"
  },
  {
    "id": "234e4567-e89b-12d3-a456-426614174000",
    "firstname": "Jane",
    "lastname": "Smith",
    "avatar": "https://example.com/avatar2.jpg",
    "email": "jane.smith@example.com"
  }
]
```

## Best Practices for Teachers

1. **Always use teacher IDs**: The system prioritizes teacher IDs over names. Make sure your requests include valid teacher IDs.

2. **Session management**: Generate sessions for specific date ranges (e.g., a month at a time) rather than the entire academic year to improve performance.

3. **Current session**: Use the current session endpoint for real-time attendance taking.

4. **Establishment security**: All endpoints automatically respect the establishment ID of the logged-in teacher.

5. **Attendance statuses**: Use the standard attendance statuses: "present", "absent", "late", "left_early".

6. **Bulk operations**: Use session-based attendance endpoints for the most efficient workflow.
