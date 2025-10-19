# Attendance System Documentation

## Overview

The Attendance System is a comprehensive solution for tracking and managing student attendance within the NEXT Vision Jerid School Management System. It is designed to work seamlessly with the Timetable and Session modules, providing a robust way to record, track, and report on student attendance.

## Key Features

1. **Multi-Establishment Support**
   - Each attendance record is associated with a specific establishment
   - Access control ensures users can only view and manage attendance for their establishment
   - Establishment ID is automatically set from the user's context

2. **Flexible Attendance Recording**
   - Individual attendance records
   - Bulk attendance recording for entire classes
   - Session-based attendance recording
   - Support for multiple attendance statuses:
     - Present
     - Absent
     - Late
     - Left Early

3. **Role-Based Access Control**
   - Teachers: Can record and view attendance for their classes
   - Administrators: Full access to all attendance records
   - Parents: Can view their children's attendance records
   - Students: Can view their own attendance records

4. **Integration with Timetable**
   - Attendance records can be linked to timetable entries
   - Automatic population of class and subject information
   - Session-based attendance tracking

5. **Reporting and Analytics**
   - Student-specific attendance reports
   - Class-wide attendance statistics
   - Date range filtering
   - Status-based filtering

## Data Model

### Attendance Entity

```typescript
@Entity()
export class Attendance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  studentId: string;

  @Column({ type: 'uuid', nullable: true })
  timetableEntryId?: string;

  @Column({ type: 'uuid', nullable: false })
  sessionId: string;

  @Column({ type: 'uuid', nullable: true })
  etablissementId?: string;

  @Column({
    type: 'enum',
    enum: AttendanceStatus,
    default: AttendanceStatus.PRESENT,
  })
  status: AttendanceStatus;

  @Column({ nullable: true, type: 'text' })
  notes: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;

  @Column({ nullable: true })
  createdBy: string;

  @Column({ nullable: true })
  updatedBy: string;
}
```

## API Endpoints

### 1. Create Attendance Record
```http
POST /attendance
Authorization: Bearer <token>
Content-Type: application/json

{
  "studentId": "uuid",
  "timetableEntryId": "uuid",
  "date": "YYYY-MM-DD",
  "status": "present|absent|late|left_early",
  "notes": "Optional notes"
}
```

### 2. Bulk Create Attendance Records
```http
POST /attendance/bulk
Authorization: Bearer <token>
Content-Type: application/json

{
  "timetableEntryId": "uuid",
  "date": "YYYY-MM-DD",
  "records": [
    {
      "studentId": "uuid",
      "attendance": {
        "status": "present|absent|late|left_early",
        "notes": "Optional notes"
      }
    }
  ]
}
```

### 3. Get Attendance Records
```http
GET /attendance
Authorization: Bearer <token>
```

### 4. Get Student Attendance
```http
GET /attendance/student/:studentId
Authorization: Bearer <token>
Query Parameters:
  - startDate: YYYY-MM-DD (optional)
  - endDate: YYYY-MM-DD (optional)
  - status: present|absent|late|left_early (optional)
```

### 5. Update Attendance Record
```http
PATCH /attendance/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "present|absent|late|left_early",
  "notes": "Updated notes"
}
```

### 6. Delete Attendance Record
```http
DELETE /attendance/:id
Authorization: Bearer <token>
```

## Security Considerations

1. **Establishment Isolation**
   - All queries are filtered by establishment ID
   - Users can only access records within their establishment
   - Establishment ID is automatically set from the user's context

2. **Role-Based Access**
   - JWT authentication required for all endpoints
   - Role-based guards ensure proper access control
   - Parent/student access restricted to their own records

3. **Data Validation**
   - Input validation using class-validator
   - Type checking for all fields
   - Proper error handling and logging

## Integration Points

1. **Timetable Module**
   - Links attendance records to timetable entries
   - Provides class and subject context
   - Enables session-based attendance tracking

2. **Session Module**
   - Manages session status and lifecycle
   - Updates session statistics based on attendance
   - Provides session context for attendance records

3. **Notification System**
   - Sends notifications for absent students
   - Alerts for late arrivals
   - Parent notifications for attendance issues

## Best Practices

1. **Recording Attendance**
   - Record attendance as soon as possible
   - Use bulk recording for efficiency
   - Include relevant notes for special cases

2. **Data Management**
   - Regular backups of attendance data
   - Proper error handling and logging
   - Maintain data integrity across establishments

3. **Performance**
   - Use appropriate indexes for queries
   - Implement pagination for large datasets
   - Cache frequently accessed data

## Future Enhancements

1. **Analytics Dashboard**
   - Visual attendance trends
   - Class performance metrics
   - Custom report generation

2. **Mobile Support**
   - Mobile-friendly interface
   - QR code-based attendance
   - Offline support

3. **Integration Features**
   - Calendar integration
   - Export to various formats
   - API for third-party integration