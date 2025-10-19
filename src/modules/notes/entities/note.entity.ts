import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { NotesCollection } from './notes-collection.entity';

/**
 * @entity Note
 * @description Represents a note in a collection
 *
 * This entity stores note content and relationships with collections
 */
@Entity('note')
export class Note {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ApiProperty({ description: 'Note title' })
  @Column()
  title: string;

  @ApiProperty({ description: 'Note content in HTML format' })
  @Column({ type: 'text' })
  content: string;

  @ApiProperty({ description: 'Order in the collection' })
  @Column({ default: 0 })
  order: number;

  @ApiProperty({ description: 'Collection ID' })
  @Column()
  collectionId: string;

  @ManyToOne(() => NotesCollection, (collection) => collection.notes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'collectionId' })
  collection: NotesCollection;

  @Column({ nullable: true })
  createdBy: string;

  @Column({ nullable: true })
  updatedBy: string;
}
