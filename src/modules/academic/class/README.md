# Class Module Documentation

This document provides information about the Class module API endpoints and how to integrate with them from the frontend.

## Overview

The Class module allows you to manage classes within an establishment. Each class belongs to a grade and has a supervisor (teacher). Classes are now properly associated with an establishment through the `etablissementId` field, which is automatically set from the JWT token.

## API Endpoints

### Create a Class

**Endpoint:** `POST /class`

**Description:** Creates a new class in the system.

**Authentication:** Required (JWT token)

**Request Body:**
```json
{
  "name": "Class A",
  "gradeId": "3f4b7e67-9d23-4c2b-a4b1-0f9e1c5b8d3c",
  "supervisorId": "1d2c3a4b-5e6f-7g8h-9i0j-1k2l3m4n5o6p"
}
```

**Notes:**
- The `etablissementId` is automatically set from the JWT token
- The `createdBy` field is automatically set to the user ID from the JWT token

**Response:**
```json
{
  "id": "7e8f9g0h-1i2j-3k4l-5m6n-7o8p9q0r1s2t",
  "name": "Class A",
  "gradeId": "3f4b7e67-9d23-4c2b-a4b1-0f9e1c5b8d3c",
  "supervisorId": "1d2c3a4b-5e6f-7g8h-9i0j-1k2l3m4n5o6p",
  "etablissementId": "5a6b7c8d-9e0f-1a2b-3c4d-5e6f7g8h9i0j",
  "createdBy": "user-id-from-jwt",
  "createdAt": "2023-06-15T10:30:00.000Z",
  "updatedAt": "2023-06-15T10:30:00.000Z"
}
```

### Get All Classes

**Endpoint:** `GET /class`

**Description:** Retrieves all classes for the current establishment.

**Authentication:** Required (JWT token)

**Notes:**
- Classes are automatically filtered by the establishment ID from the JWT token
- Returns only classes that belong to the user's establishment

**Response:**
```json
[
  {
    "id": "7e8f9g0h-1i2j-3k4l-5m6n-7o8p9q0r1s2t",
    "name": "Class A",
    "gradeId": "3f4b7e67-9d23-4c2b-a4b1-0f9e1c5b8d3c",
    "supervisorId": "1d2c3a4b-5e6f-7g8h-9i0j-1k2l3m4n5o6p",
    "etablissementId": "5a6b7c8d-9e0f-1a2b-3c4d-5e6f7g8h9i0j",
    "createdBy": "user-id",
    "createdAt": "2023-06-15T10:30:00.000Z",
    "updatedAt": "2023-06-15T10:30:00.000Z",
    "grade": {
      "id": "3f4b7e67-9d23-4c2b-a4b1-0f9e1c5b8d3c",
      "name": "Grade 1"
    },
    "students": [
      {
        "id": "student-id-1",
        "firstName": "John",
        "lastName": "Doe"
      }
    ]
  }
]
```

### Get a Class by ID

**Endpoint:** `GET /class/:id`

**Description:** Retrieves a specific class by its ID.

**Authentication:** Required (JWT token)

**Notes:**
- The class must belong to the user's establishment (determined by JWT token)
- Returns 404 if the class doesn't exist or doesn't belong to the user's establishment

**Response:**
```json
{
  "id": "7e8f9g0h-1i2j-3k4l-5m6n-7o8p9q0r1s2t",
  "name": "Class A",
  "gradeId": "3f4b7e67-9d23-4c2b-a4b1-0f9e1c5b8d3c",
  "supervisorId": "1d2c3a4b-5e6f-7g8h-9i0j-1k2l3m4n5o6p",
  "etablissementId": "5a6b7c8d-9e0f-1a2b-3c4d-5e6f7g8h9i0j",
  "createdBy": "user-id",
  "createdAt": "2023-06-15T10:30:00.000Z",
  "updatedAt": "2023-06-15T10:30:00.000Z",
  "grade": {
    "id": "3f4b7e67-9d23-4c2b-a4b1-0f9e1c5b8d3c",
    "name": "Grade 1"
  },
  "students": [
    {
      "id": "student-id-1",
      "firstName": "John",
      "lastName": "Doe"
    }
  ]
}
```

### Update a Class

**Endpoint:** `PATCH /class/:id`

**Description:** Updates an existing class.

**Authentication:** Required (JWT token)

**Request Body:**
```json
{
  "name": "Class A Updated",
  "gradeId": "updated-grade-id",
  "supervisorId": "updated-supervisor-id"
}
```

**Notes:**
- The class must belong to the user's establishment (determined by JWT token)
- The `updatedBy` field is automatically set to the user ID from the JWT token
- Returns 404 if the class doesn't exist or doesn't belong to the user's establishment

**Response:**
```json
{
  "id": "7e8f9g0h-1i2j-3k4l-5m6n-7o8p9q0r1s2t",
  "name": "Class A Updated",
  "gradeId": "updated-grade-id",
  "supervisorId": "updated-supervisor-id",
  "etablissementId": "5a6b7c8d-9e0f-1a2b-3c4d-5e6f7g8h9i0j",
  "createdBy": "user-id",
  "updatedBy": "user-id-from-jwt",
  "createdAt": "2023-06-15T10:30:00.000Z",
  "updatedAt": "2023-06-15T11:45:00.000Z"
}
```

### Delete a Class

**Endpoint:** `DELETE /class/:id`

**Description:** Deletes a class from the system.

**Authentication:** Required (JWT token)

**Notes:**
- The class must belong to the user's establishment (determined by JWT token)
- Returns 404 if the class doesn't exist or doesn't belong to the user's establishment

**Response:**
```
No content (204)
```

## Frontend Integration

### Example: Creating a Class

```typescript
// Example using Axios
import axios from 'axios';

const createClass = async (classData) => {
  try {
    const response = await axios.post('/class', {
      name: classData.name,
      gradeId: classData.gradeId,
      supervisorId: classData.supervisorId
      // No need to send etablissementId, createdBy, or updatedBy
      // These are set automatically by the backend
    }, {
      headers: {
        'Authorization': `Bearer ${yourJwtToken}`
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Error creating class:', error);
    throw error;
  }
};
```

### Example: Fetching Classes for Current Establishment

```typescript
// Example using Axios
import axios from 'axios';

const getClasses = async () => {
  try {
    const response = await axios.get('/class', {
      headers: {
        'Authorization': `Bearer ${yourJwtToken}`
      }
    });
    
    // Classes are already filtered by establishment ID from JWT
    return response.data;
  } catch (error) {
    console.error('Error fetching classes:', error);
    throw error;
  }
};
```

## Important Notes

1. The `etablissementId` field is now automatically set from the JWT token for all operations.
2. The `createdBy` and `updatedBy` fields are automatically set from the user ID in the JWT token.
3. All list operations automatically filter by the establishment ID from the JWT token.
4. All operations on a specific class (get, update, delete) verify that the class belongs to the user's establishment.

This ensures that users can only access and modify classes within their own establishment.
