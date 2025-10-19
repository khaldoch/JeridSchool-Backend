import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { UserEntity } from '../../../gloabal/UserEntity';
import { Note } from './note.entity';

export enum CollectionVisibility {
  PRIVATE = 'private',
  PUBLIC = 'public',
}

/**
 * @entity NotesCollection
 * @description Represents a collection of notes
 *
 * This entity stores collection information and relationships with notes and owners
 */
@Entity('notes_collection')
export class NotesCollection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ApiProperty({ description: 'Collection name' })
  @Column()
  name: string;

  @ApiProperty({
    description: 'Visibility setting',
    enum: CollectionVisibility,
    default: CollectionVisibility.PRIVATE,
  })
  @Column({
    type: 'enum',
    enum: CollectionVisibility,
    default: CollectionVisibility.PRIVATE,
  })
  visibility: CollectionVisibility;

  @ApiProperty({ description: 'Owner ID' })
  @Column()
  ownerId: string;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'ownerId' })
  owner: UserEntity;

  @ApiProperty({
    description: 'Notes in this collection',
    type: [Note],
  })
  @OneToMany(() => Note, (note) => note.collection, {
    cascade: true,
    eager: true,
  })
  notes: Note[];

  @ApiProperty({ description: 'Number of notes in the collection' })
  @Column({ default: 0 })
  noteCount: number;

  @ApiProperty({ description: 'Topic or subject of the collection' })
  @Column({ nullable: true })
  topic: string;

  @Column({ nullable: true })
  createdBy: string;

  @Column({ nullable: true })
  updatedBy: string;

  @Column({ nullable: true })
  etablissementId: string;
}
