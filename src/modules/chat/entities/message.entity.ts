import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { UserEntity } from '../../../gloabal/UserEntity';
import { Conversation } from './conversation.entity';

@Entity('message')
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text')
  content: string;

  @Column({ nullable: true })
  fileName: string;

  @Column({ nullable: true })
  filePath: string;

  @Column({ nullable: true })
  fileSize: number;

  @Column({ nullable: true })
  mimeType: string;

  @Column({ default: 'text' })
  messageType: 'text' | 'file' | 'image';

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'sender_id', referencedColumnName: 'id' })
  sender: UserEntity;

  @Column('uuid', { name: 'sender_id', nullable: false })
  senderId: string;

  // Add a separate column for senderId to ensure compatibility with both naming conventions
  @Column('uuid', { name: 'senderId', nullable: false })
  senderIdCamelCase: string;

  @ManyToOne(() => Conversation, (conversation) => conversation.messages)
  @JoinColumn({ name: 'conversation_id', referencedColumnName: 'id' })
  conversation: Conversation;

  @Column('uuid', { name: 'conversation_id', nullable: false })
  conversationId: string;

  // Add a separate column for conversationId to ensure compatibility with both naming conventions
  @Column('uuid', { name: 'conversationId', nullable: false })
  conversationIdCamelCase: string;

  @Column({ default: false })
  isRead: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  syncIds() {
    // Keep both sender_id and senderId in sync
    if (this.senderId && !this.senderIdCamelCase) {
      this.senderIdCamelCase = this.senderId;
    } else if (!this.senderId && this.senderIdCamelCase) {
      this.senderId = this.senderIdCamelCase;
    }

    // Keep both conversation_id and conversationId in sync
    if (this.conversationId && !this.conversationIdCamelCase) {
      this.conversationIdCamelCase = this.conversationId;
    } else if (!this.conversationId && this.conversationIdCamelCase) {
      this.conversationId = this.conversationIdCamelCase;
    }
  }
}
