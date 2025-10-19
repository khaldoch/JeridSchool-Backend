import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

export enum ActivityType {
  STUDENT = 'student',
  TEACHER = 'teacher',
  PARENT = 'parent',
  CLASS = 'class',
  SUBJECT = 'subject',
  ADMIN = 'admin',
  GRADE = 'grade',
  CLASSROOM = 'classroom',
}

export enum ActionType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
}

@Entity()
export class ActivityLog {
  @ApiProperty({ description: 'Unique identifier for the activity log' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({
    description: 'Type of entity that was affected',
    enum: ActivityType,
  })
  @Column({
    type: 'enum',
    enum: ActivityType,
  })
  @Index()
  type: ActivityType;

  @ApiProperty({
    description: 'Action that was performed',
    enum: ActionType,
  })
  @Column({
    type: 'enum',
    enum: ActionType,
  })
  action: ActionType;

  @ApiProperty({ description: 'ID of the entity that was affected' })
  @Column()
  @Index()
  entityId: string;

  @ApiProperty({ description: 'Name of the entity that was affected' })
  @Column()
  entityName: string;

  @ApiProperty({ description: 'Timestamp when the activity occurred' })
  @CreateDateColumn()
  @Index()
  timestamp: Date;

  @ApiProperty({ description: 'Details about the activity' })
  @Column({ type: 'text', nullable: true })
  details: string;

  @ApiProperty({ description: 'ID of the user who performed the action' })
  @Column()
  @Index()
  performedById: string;

  @ApiProperty({ description: 'Name of the user who performed the action' })
  @Column()
  performedByName: string;

  @ApiProperty({ description: 'Role of the user who performed the action' })
  @Column({ nullable: true })
  performedByRole: string;

  @ApiProperty({
    description: 'ID of the establishment where the activity occurred',
  })
  @Column({ nullable: true })
  @Index()
  etablissementId: string;
}
