# Parent API Integration Guide

This guide provides detailed information for frontend developers on how to integrate with the Timetable and Attendance System API for parent-specific functionality.

## Authentication

All API requests require authentication using a JWT token.

```http
Authorization: Bearer <token>
```

## Accessing Child Information

As a parent, you can access information about your children through the API. The system automatically links your account to your children's accounts.

### 1. Get Children List

Retrieves the list of children associated with the logged-in parent.

```http
GET /parent/children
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
    "class": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Grade 3 B",
      "academicYear": "2023-2024"
    }
  },
  {
    "id": "234e4567-e89b-12d3-a456-426614174000",
    "firstname": "Jane",
    "lastname": "Doe",
    "avatar": "https://example.com/avatar2.jpg",
    "class": {
      "id": "660e8400-e29b-41d4-a716-446655440000",
      "name": "Grade 5 A",
      "academicYear": "2023-2024"
    }
  }
]
```

## Timetable Endpoints for Parents

### 1. Get Child's Timetable

Retrieves the timetable for a specific child.

```http
GET /timetable/student?childId=123e4567-e89b-12d3-a456-426614174000&className=Grade%203%20B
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
          "teacher": "Ahmed Ahmed",
          "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        },
        {
          "time": "10:00 => 11:00",
          "salle": "LAB211",
          "subject": "Mathematics",
          "teacher": "Mohamed Ali",
          "teacherID": "95c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        }
      ],
      "Tuesday": [
        {
          "time": "09:00 => 10:00",
          "salle": "LAB210",
          "subject": "Science",
          "teacher": "Sara Hassan",
          "teacherID": "a5c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        }
      ],
      "Wednesday": [
        {
          "time": "10:00 => 11:00",
          "salle": "LAB210",
          "subject": "English",
          "teacher": "Ahmed Ahmed",
          "teacherID": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        }
      ],
      "Thursday": [
        {
          "time": "11:00 => 12:00",
          "salle": "LAB210",
          "subject": "History",
          "teacher": "Fatima Omar",
          "teacherID": "b5c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        }
      ],
      "Friday": [
        {
          "time": "09:00 => 10:00",
          "salle": "LAB212",
          "subject": "Art",
          "teacher": "Layla Karim",
          "teacherID": "c5c2b2ae-0581-49fa-9a59-f2a784bfabaa"
        }
      ],
      "Saturday": [],
      "Sunday": []
    }
  ]
}
```

## Session Endpoints for Parents

### 1. Get Sessions for Child's Class

Retrieves sessions for a specific child's class.

```http
GET /sessions/class/550e8400-e29b-41d4-a716-446655440000?childId=123e4567-e89b-12d3-a456-426614174000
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
    "classId": "550e8400-e29b-41d4-a716-446655440000",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "09:00 => 10:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "completed",
    "notes": "Covered chapters 1-3"
  },
  {
    "id": "234e4567-e89b-12d3-a456-426614174000",
    "teacherId": "95c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Mohamed Ali",
    "className": "Grade 3 B",
    "classId": "550e8400-e29b-41d4-a716-446655440000",
    "subjectName": "Mathematics",
    "day": "Monday",
    "timeSlot": "10:00 => 11:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "completed",
    "notes": "Covered algebra basics"
  }
]
```

### 2. Get Sessions for Child's Class by Date

Retrieves sessions for a specific child's class on a specific date.

```http
GET /sessions/class/550e8400-e29b-41d4-a716-446655440000/date/2023-11-20?childId=123e4567-e89b-12d3-a456-426614174000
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
    "classId": "550e8400-e29b-41d4-a716-446655440000",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "09:00 => 10:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "completed",
    "notes": "Covered chapters 1-3"
  },
  {
    "id": "234e4567-e89b-12d3-a456-426614174000",
    "teacherId": "95c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Mohamed Ali",
    "className": "Grade 3 B",
    "classId": "550e8400-e29b-41d4-a716-446655440000",
    "subjectName": "Mathematics",
    "day": "Monday",
    "timeSlot": "10:00 => 11:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "completed",
    "notes": "Covered algebra basics"
  }
]
```

### 3. Get Sessions for Child's Class by Date Range

Retrieves sessions for a specific child's class within a date range.

```http
GET /sessions/class/550e8400-e29b-41d4-a716-446655440000/date-range?startDate=2023-11-20&endDate=2023-11-24&childId=123e4567-e89b-12d3-a456-426614174000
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
    "classId": "550e8400-e29b-41d4-a716-446655440000",
    "subjectName": "English",
    "day": "Monday",
    "timeSlot": "09:00 => 10:00",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "completed",
    "notes": "Covered chapters 1-3"
  },
  {
    "id": "345e4567-e89b-12d3-a456-426614174000",
    "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Ahmed Ahmed",
    "className": "Grade 3 B",
    "classId": "550e8400-e29b-41d4-a716-446655440000",
    "subjectName": "English",
    "day": "Wednesday",
    "timeSlot": "10:00 => 11:00",
    "date": "2023-11-22T00:00:00.000Z",
    "status": "ongoing",
    "notes": null
  }
]
```

## Attendance Endpoints for Parents

### 1. Get Child's Attendance Records

Retrieves attendance records for a specific child.

```http
GET /attendance/student/123e4567-e89b-12d3-a456-426614174000?startDate=2023-11-01&endDate=2023-11-30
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
    "timetable": {
      "className": "Grade 3 B",
      "subject": "English",
      "day": "Monday",
      "timeSlot": "09:00 => 10:00"
    }
  },
  {
    "id": "678e4567-e89b-12d3-a456-426614174000",
    "studentId": "123e4567-e89b-12d3-a456-426614174000",
    "timetableEntryId": "660e8400-e29b-41d4-a716-446655440000",
    "date": "2023-11-20T00:00:00.000Z",
    "status": "present",
    "notes": "",
    "timetable": {
      "className": "Grade 3 B",
      "subject": "Mathematics",
      "day": "Monday",
      "timeSlot": "10:00 => 11:00"
    }
  }
]
```

### 2. Get Child's Attendance Records by Status

Retrieves attendance records for a specific child filtered by status.

```http
GET /attendance/student/123e4567-e89b-12d3-a456-426614174000?startDate=2023-11-01&endDate=2023-11-30&status=absent
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "id": "789e4567-e89b-12d3-a456-426614174000",
    "studentId": "123e4567-e89b-12d3-a456-426614174000",
    "timetableEntryId": "770e8400-e29b-41d4-a716-446655440000",
    "date": "2023-11-21T00:00:00.000Z",
    "status": "absent",
    "notes": "Sick leave",
    "timetable": {
      "className": "Grade 3 B",
      "subject": "Science",
      "day": "Tuesday",
      "timeSlot": "09:00 => 10:00"
    }
  }
]
```

### 3. Get Child's Attendance Report

Retrieves a comprehensive attendance report for a specific child.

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
    },
    {
      "subject": "Mathematics",
      "total": 8,
      "present": 7,
      "absent": 0,
      "late": 0,
      "left_early": 1,
      "presentPercentage": 87.5,
      "absentPercentage": 0,
      "latePercentage": 0,
      "leftEarlyPercentage": 12.5
    },
    {
      "subject": "Science",
      "total": 4,
      "present": 3,
      "absent": 1,
      "late": 0,
      "left_early": 0,
      "presentPercentage": 75,
      "absentPercentage": 25,
      "latePercentage": 0,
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
    },
    {
      "id": "678e4567-e89b-12d3-a456-426614174000",
      "date": "2023-11-20",
      "status": "present",
      "subject": "Mathematics",
      "timeSlot": "10:00 => 11:00",
      "notes": ""
    },
    {
      "id": "789e4567-e89b-12d3-a456-426614174000",
      "date": "2023-11-21",
      "status": "absent",
      "subject": "Science",
      "timeSlot": "09:00 => 10:00",
      "notes": "Sick leave"
    }
  ]
}
```

### 4. Submit Absence Explanation

Submits an explanation for a child's absence.

```http
POST /attendance/explanation
Authorization: Bearer <token>
Content-Type: application/json

{
  "attendanceId": "789e4567-e89b-12d3-a456-426614174000",
  "studentId": "123e4567-e89b-12d3-a456-426614174000",
  "explanation": "My child was sick with a fever. Doctor's note attached.",
  "attachmentUrl": "https://example.com/doctors-note.pdf"
}
```

**Response:**

```json
{
  "id": "890e4567-e89b-12d3-a456-426614174000",
  "attendanceId": "789e4567-e89b-12d3-a456-426614174000",
  "studentId": "123e4567-e89b-12d3-a456-426614174000",
  "explanation": "My child was sick with a fever. Doctor's note attached.",
  "attachmentUrl": "https://example.com/doctors-note.pdf",
  "status": "pending",
  "createdAt": "2023-11-22T10:15:30.000Z",
  "updatedAt": "2023-11-22T10:15:30.000Z"
}
```

## Communication Endpoints

### 1. Contact Teacher

Sends a message to a teacher regarding a specific child.

```http
POST /communication/message
Authorization: Bearer <token>
Content-Type: application/json

{
  "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
  "studentId": "123e4567-e89b-12d3-a456-426614174000",
  "subject": "Question about English homework",
  "message": "Hello, I noticed my child is struggling with the recent English assignment. Could you provide some additional guidance?"
}
```

**Response:**

```json
{
  "id": "901e4567-e89b-12d3-a456-426614174000",
  "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
  "studentId": "123e4567-e89b-12d3-a456-426614174000",
  "parentId": "456e4567-e89b-12d3-a456-426614174000",
  "subject": "Question about English homework",
  "message": "Hello, I noticed my child is struggling with the recent English assignment. Could you provide some additional guidance?",
  "status": "sent",
  "createdAt": "2023-11-22T10:30:45.000Z",
  "updatedAt": "2023-11-22T10:30:45.000Z"
}
```

### 2. Get Messages

Retrieves messages related to a specific child.

```http
GET /communication/messages?studentId=123e4567-e89b-12d3-a456-426614174000
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "id": "901e4567-e89b-12d3-a456-426614174000",
    "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Ahmed Ahmed",
    "studentId": "123e4567-e89b-12d3-a456-426614174000",
    "parentId": "456e4567-e89b-12d3-a456-426614174000",
    "subject": "Question about English homework",
    "message": "Hello, I noticed my child is struggling with the recent English assignment. Could you provide some additional guidance?",
    "status": "read",
    "createdAt": "2023-11-22T10:30:45.000Z",
    "updatedAt": "2023-11-22T10:35:20.000Z"
  },
  {
    "id": "012e4567-e89b-12d3-a456-426614174000",
    "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
    "teacherName": "Ahmed Ahmed",
    "studentId": "123e4567-e89b-12d3-a456-426614174000",
    "parentId": "456e4567-e89b-12d3-a456-426614174000",
    "subject": "RE: Question about English homework",
    "message": "Thank you for reaching out. I've prepared some additional exercises that might help. I'll send them home with John tomorrow.",
    "status": "unread",
    "createdAt": "2023-11-22T14:20:10.000Z",
    "updatedAt": "2023-11-22T14:20:10.000Z"
  }
]
```

## Best Practices for Parents

1. **Child ID**: Always include your child's ID when fetching data to ensure you only receive relevant information.

2. **Date ranges**: When querying attendance records, provide date ranges to limit the amount of data returned.

3. **Attendance report**: Use the comprehensive attendance report endpoint to get detailed statistics about your child's attendance.

4. **Establishment security**: All endpoints automatically respect the establishment ID of the logged-in parent.

5. **Multiple children**: If you have multiple children in the system, make sure to specify which child you're requesting information for.
