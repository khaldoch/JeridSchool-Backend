import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { TeacherProfile } from '../../user-managment/teacher/entities/teacher-profile.entity';
import { Class } from '../../academic/class/entities/class.entity';
import { Subject } from '../../academic/subject/entities/subject.entity';

export enum SessionStatus {
  ONGOING = 'ongoing',
  REPORTED = 'reported',
  NOT_REPORTED = 'not_reported',
  CANCELED = 'canceled',
  PENDING = 'pending', // New status for sessions with pending attendance
}

/**
 * @entity Session
 * @description Represents a teaching session
 *
 * This entity stores session information and relationships with teachers, classes, and subjects
 */
@Entity()
export class Session {
  @ApiProperty({ description: 'Session ID' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Created At' })
  @Column({
    name: 'createdAt',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt: Date;

  @ApiProperty({ description: 'Updated At' })
  @Column({
    name: 'updatedAt',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;

  @ApiProperty({ description: 'Created By' })
  @Column({ name: 'createdBy', nullable: true })
  createdBy: string;

  @ApiProperty({ description: 'Updated By' })
  @Column({ name: 'updatedBy', nullable: true })
  updatedBy: string;
  @ApiProperty({ description: 'Teacher ID' })
  @Column({ type: 'uuid', name: 'teacherId' })
  @Index()
  teacherId: string;

  @ApiProperty({ description: 'Teacher Name' })
  @Column({ name: 'teacherName', nullable: true })
  teacherName: string;

  @ManyToOne(() => TeacherProfile)
  @JoinColumn({ name: 'teacherId' })
  teacherProfile: TeacherProfile;

  /**
   * Getter for backward compatibility
   * Returns the teacher profile as teacher
   */
  get teacher() {
    if (!this.teacherProfile || !this.teacherProfile.user) return null;

    // Return a simplified version of teacher for the frontend
    return {
      id: this.teacherProfile.userId,
      firstname: this.teacherProfile.user.firstname,
      lastname: this.teacherProfile.user.lastname,
      email: this.teacherProfile.user.email,
      title: this.teacherProfile.title,
    };
  }

  /**
   * Setter for backward compatibility
   */
  set teacher(value: any) {
    // This is intentionally empty as we're using teacherProfile internally
  }

  @ApiProperty({ description: 'Class name (e.g., "Grade 1 A")' })
  @Column({ name: 'className' })
  className: string;

  @ApiProperty({ description: 'Class ID' })
  @Column({ type: 'uuid', name: 'classId', nullable: true })
  classId: string;

  @ManyToOne(() => Class)
  @JoinColumn({ name: 'classId' })
  class: Class;

  @ApiProperty({ description: 'Subject name' })
  @Column({ name: 'subjectName' })
  subjectName: string;

  @ApiProperty({ description: 'Subject ID' })
  @Column({ type: 'uuid', name: 'subjectId', nullable: true })
  subjectId: string;

  @ManyToOne(() => Subject)
  @JoinColumn({ name: 'subjectId' })
  subject: Subject;

  @ApiProperty({ description: 'Day of week (e.g., "Monday")' })
  @Column({ name: 'day' })
  day: string;

  @ApiProperty({ description: 'Time slot (e.g., "08:00 => 08:45")' })
  @Column({ name: 'timeSlot' })
  timeSlot: string;

  @ApiProperty({ description: 'Date of the session' })
  @Column({ type: 'date' })
  @Index()
  date: Date;

  @ApiProperty({ enum: SessionStatus, enumName: 'SessionStatus' })
  @Column({
    type: 'enum',
    enum: SessionStatus,
    default: SessionStatus.PENDING,
  })
  status: SessionStatus;

  @ApiProperty({ description: 'Notes about the session' })
  @Column({ nullable: true, type: 'text' })
  notes: string;

  @ApiProperty({ description: 'Timetable entry ID this session is based on' })
  @Column({ type: 'uuid', name: 'timetableEntryId', nullable: true })
  timetableEntryId: string;

  @ApiProperty({ description: 'Number of students expected in this session' })
  @Column({ name: 'studentCount', default: 0 })
  studentCount: number;

  @ApiProperty({ description: 'Number of students marked present' })
  @Column({ name: 'presentCount', default: 0 })
  presentCount: number;

  @ApiProperty({ description: 'Number of students marked absent' })
  @Column({ name: 'absentCount', default: 0 })
  absentCount: number;

  @ApiProperty({ description: 'Number of students marked late' })
  @Column({ name: 'lateCount', default: 0 })
  lateCount: number;

  @ApiProperty({ description: 'Number of students who left early' })
  @Column({ name: 'leftEarlyCount', default: 0 })
  leftEarlyCount: number;

  @ApiProperty({
    description: 'Whether attendance has been taken for this session',
  })
  @Column({ name: 'attendanceTaken', default: false })
  attendanceTaken: boolean;

  @Column({ type: 'uuid', name: 'etablissementId', nullable: true })
  etablissementId: string;
}
