import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

export enum NotificationType {
  ATTENDANCE = 'attendance',
  ANNOUNCEMENT = 'announcement',
  GRADE = 'grade',
  OTHER = 'other',
}

@Entity()
export class Notification {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'User ID who should receive the notification' })
  @Column({ type: 'uuid', name: 'userid' })
  @Index()
  userId: string;

  @ApiProperty({ description: 'Title of the notification' })
  @Column()
  title: string;

  @ApiProperty({ description: 'Content of the notification' })
  @Column({ type: 'text' })
  content: string;

  @ApiProperty({ enum: NotificationType, enumName: 'NotificationType' })
  @Column({
    type: 'enum',
    enum: NotificationType,
    default: NotificationType.OTHER,
  })
  type: NotificationType;

  @ApiProperty({ description: 'Whether the notification has been read' })
  @Column({ default: false })
  isRead: boolean;

  @ApiProperty({
    description: 'Related entity ID (e.g., attendance ID, announcement ID)',
  })
  @Column({ type: 'uuid', nullable: true, name: 'relatedentityid' })
  relatedEntityId: string;

  @CreateDateColumn({ name: 'createdat' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedat' })
  updatedAt: Date;

  @ApiProperty({ required: false })
  @Column({ nullable: true, name: 'createdby' })
  createdBy: string;

  @ApiProperty({ required: false })
  @Column({ nullable: true, name: 'updatedby' })
  updatedBy: string;
}
