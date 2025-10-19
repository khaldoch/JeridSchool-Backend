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
import { FlashcardCard } from './flashcard-card.entity';

export enum DeckVisibility {
  PRIVATE = 'private',
  PUBLIC = 'public',
}

/**
 * @entity FlashcardDeck
 * @description Represents a deck of flashcards
 *
 * This entity stores deck information and relationships with cards and owners
 */
@Entity()
export class FlashcardDeck {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
  @ApiProperty({ description: 'Deck name' })
  @Column()
  name: string;

  @ApiProperty({
    description: 'Visibility setting',
    enum: DeckVisibility,
    default: DeckVisibility.PRIVATE,
  })
  @Column({
    type: 'enum',
    enum: DeckVisibility,
    default: DeckVisibility.PRIVATE,
  })
  visibility: DeckVisibility;

  @ApiProperty({ description: 'Owner ID' })
  @Column()
  ownerId: string;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'ownerId' })
  owner: UserEntity;

  @ApiProperty({
    description: 'Flashcards in this deck',
    type: [FlashcardCard],
  })
  @OneToMany(() => FlashcardCard, (card) => card.deck, {
    cascade: true,
    eager: true,
  })
  cards: FlashcardCard[];

  @ApiProperty({ description: 'Number of cards in the deck' })
  @Column({ default: 0 })
  cardCount: number;

  @Column({ nullable: true })
  createdBy: string;

  @Column({ nullable: true })
  updatedBy: string;

  @Column({ nullable: true })
  etablissementId: string;
}
