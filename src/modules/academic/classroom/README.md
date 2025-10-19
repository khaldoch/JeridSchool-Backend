# Classroom Module

This module provides API endpoints for managing classrooms within establishments.

## Features

- Create, read, update, and delete classrooms
- Associate classrooms with establishments
- Role-based access control
- Automatic establishment detection for admin users

## API Endpoints

### Create a Classroom

```
POST /classrooms
```

**Notes for Admin users:**
- The establishment ID is automatically set to the admin's establishment
- No need to provide an `etablissementId` in the request body

**Notes for SuperAdmin users:**
- Can create classrooms for any establishment
- Must provide an `etablissementId` in the request body if not associated with an establishment

### Get All Classrooms

```
GET /classrooms
```

**Notes:**
- Only accessible to SuperAdmin users
- Returns all classrooms across all establishments

### Get Classrooms for Current Establishment

```
GET /classrooms/etablissement
```

**Notes:**
- Automatically uses the current user's establishment ID
- Works for both Admin and SuperAdmin users

### Get Classrooms for Specific Establishment

```
GET /classrooms/etablissement/:id
```

**Notes:**
- Only accessible to SuperAdmin users
- Admin users should use the `/classrooms/etablissement` endpoint instead

### Get Classroom by ID

```
GET /classrooms/:id
```

**Notes:**
- Admin users can only view classrooms in their own establishment
- SuperAdmin users can view any classroom

### Update Classroom

```
PATCH /classrooms/:id
```

**Notes for Admin users:**
- Can only update classrooms in their own establishment
- Cannot change the establishment ID
- The establishment ID is automatically set to the admin's establishment

**Notes for SuperAdmin users:**
- Can update any classroom
- Can change the establishment ID

### Delete Classroom

```
DELETE /classrooms/:id
```

**Notes:**
- Admin users can only delete classrooms in their own establishment
- SuperAdmin users can delete any classroom

### Public Access to Classrooms

```
GET /classrooms/public/etablissement/:id
```

**Notes:**
- Publicly accessible without authentication
- Returns classrooms for the specified establishment

## Example Request Body

```json
{
  "name": "Room 101",
  "type": "Regular Classroom",
  "capacity": 30,
  "floor": "1st Floor",
  "building": "Main Building",
  "features": [
    "Projector",
    "Whiteboard",
    "Air Conditioning",
    "Smart Board"
  ],
  "notes": "Recently renovated with new desks and chairs",
  "isActive": true
}
```

For Admin users, the `etablissementId` is automatically set to the admin's establishment.
For SuperAdmin users, you can optionally include `etablissementId` if you want to create a classroom for a specific establishment.
