# Upcoming Lesson API Documentation

## Endpoint
```
GET https://api.jeridschool.tech/server/timetable/upcoming-lesson
```

## Description
This endpoint provides real-time information about the current or upcoming lesson for the authenticated user. It returns different information based on the current time in Tunisia timezone and the user's role.

## Authentication
- **Required**: Yes (JWT Bearer Token)
- **Header**: `Authorization: Bearer <your_jwt_token>`

## Supported Roles
- `TEACHER` - Get upcoming lesson for teacher's schedule
- `STUDENT` - Get upcoming lesson for student's class schedule  
- `PARENT` - Get upcoming lesson for associated student

## Request
No request body required. User information is extracted from the JWT token.

## Response Format

### Success Response (200)
```json
{
  "status": "happening_now" | "upcoming" | "free_period",
  "subject": "Mathematics",
  "teacher": "Ahmed Ahmed", 
  "teacherId": "85c2b2ae-0581-49fa-9a59-f2a784bfabaa",
  "className": "Grade 3 B",
  "room": "LAB210",
  "day": "Monday", 
  "timeSlot": "10:00 AM => 11:00 AM",
  "currentTime": "09:45 AM",
  "currentDay": "Monday",
  "minutesUntil": 15,
  "message": "Your next lesson starts in 15 minutes",
  "date": "2025-01-06"
}
```

### Response Fields
- **status** (required): Current lesson status
  - `happening_now`: Lesson is currently in progress
  - `upcoming`: Next lesson is scheduled  
  - `free_period`: No lessons scheduled or during break time
- **subject** (nullable): Subject/course name
- **teacher** (nullable): Full name of the teacher
- **teacherId** (nullable): Unique identifier for the teacher
- **className** (nullable): Class name for students/parents
- **room** (nullable): Classroom or hall location
- **day** (nullable): Day of the week for the lesson
- **timeSlot** (nullable): Time period in 12-hour format
- **currentTime** (required): Current time in Tunisia timezone
- **currentDay** (required): Current day in Tunisia timezone
- **minutesUntil** (nullable): Minutes until lesson starts/ends
- **message** (required): Human-readable status description
- **date** (required): Date in YYYY-MM-DD format

## Error Responses

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "User not authenticated"
}
```

### 400 Bad Request
```json
{
  "statusCode": 400, 
  "message": "User must be associated with an establishment"
}
```

### 403 Forbidden
```json
{
  "statusCode": 403,
  "message": "Forbidden - User does not have the required role"
}
```

## Usage Examples

### cURL
```bash
curl -X GET \
  https://api.jeridschool.tech/server/timetable/upcoming-lesson \
  -H "Authorization: Bearer your_jwt_token_here"
```

### JavaScript/TypeScript
```javascript
const response = await fetch('https://api.jeridschool.tech/server/timetable/upcoming-lesson', {
  method: 'GET',
  headers: {
    'Authorization': 'Bearer your_jwt_token_here',
    'Content-Type': 'application/json'
  }
});

const lessonData = await response.json();
console.log(lessonData);
```

### Python
```python
import requests

headers = {
    'Authorization': 'Bearer your_jwt_token_here',
    'Content-Type': 'application/json'
}

response = requests.get(
    'https://api.jeridschool.tech/server/timetable/upcoming-lesson',
    headers=headers
)

lesson_data = response.json()
print(lesson_data)
```

## Notes
- All times are calculated based on Tunisia timezone
- The API returns real-time status based on current time
- Different user roles may see different lesson information
- Requires an active timetable to be configured for the user's establishment
- If no lessons are scheduled or during break periods, status will be `free_period`