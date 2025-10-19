import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { StudentProfile } from '../../user-managment/student/entities/student-profile.entity';
import { Session } from '../../timetable/entities/session.entity';

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  LATE = 'late',
  LEFT_EARLY = 'left_early',
}

@Entity()
export class Attendance {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Student ID' })
  @Column({ type: 'uuid', name: 'studentId' })
  @Index()
  studentId: string;

  @ManyToOne(() => StudentProfile)
  @JoinColumn({ name: 'studentId' })
  studentProfile: StudentProfile;

  @ApiProperty({ description: 'Session ID this attendance record belongs to' })
  @Column({ type: 'uuid', nullable: false, name: 'sessionId' })
  @Index()
  sessionId: string;

  @ManyToOne(() => Session)
  @JoinColumn({ name: 'sessionId' })
  session: Session;

  /**
   * Getter for backward compatibility
   * Returns the student profile as student
   */
  get student() {
    if (!this.studentProfile || !this.studentProfile.user) return null;

    // Return a simplified version of student for the frontend
    return {
      id: this.studentProfile.userId,
      firstname: this.studentProfile.user.firstname,
      lastname: this.studentProfile.user.lastname,
      email: this.studentProfile.user.email,
    };
  }

  /**
   * Setter for backward compatibility
   */
  set student(value: any) {
    // This is intentionally empty as we're using studentProfile internally
  }

  // These fields are not in the database - they come from the session relation
  // Adding as optional properties for TypeScript compatibility
  className?: string;
  subjectName?: string;
  day?: string;
  timeSlot?: string;

  // Date column doesn't exist in database - adding as optional property
  date?: Date;

  @ApiProperty({ enum: AttendanceStatus, enumName: 'AttendanceStatus' })
  @Column({
    type: 'enum',
    enum: AttendanceStatus,
    default: AttendanceStatus.PRESENT,
  })
  status: AttendanceStatus;

  // Reason column might not exist in database - adding as optional property
  reason?: string;

  @ApiProperty({
    description: 'Notes for the attendance record',
    required: false,
  })
  @Column({ type: 'text', nullable: true })
  notes?: string;

  @ApiProperty({
    description: 'Timetable Entry ID this attendance record is associated with',
    required: false,
  })
  @Column({ type: 'uuid', nullable: true, name: 'timetableEntryId' })
  @Index()
  timetableEntryId?: string;

  @ApiProperty({ description: 'Etablissement ID', required: false })
  @Column({ type: 'uuid', nullable: true })
  etablissementId?: string;

  @ApiProperty({ description: 'Created timestamp' })
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @ApiProperty({ description: 'Updated timestamp' })
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  createdBy: string;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  updatedBy: string;
}
