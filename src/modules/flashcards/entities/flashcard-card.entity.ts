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
import { FlashcardDeck } from './flashcard-deck.entity';

/**
 * @entity FlashcardCard
 * @description Represents a flashcard in a deck
 *
 * This entity stores flashcard content and relationships with decks
 */
@Entity()
export class FlashcardCard {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
  @ApiProperty({ description: 'Front text content' })
  @Column({ type: 'text' })
  frontText: string;

  @ApiProperty({ description: 'Front image URL', required: false })
  @Column({ nullable: true })
  frontImage: string;

  @ApiProperty({ description: 'Back text content' })
  @Column({ type: 'text' })
  backText: string;

  @ApiProperty({ description: 'Back image URL', required: false })
  @Column({ nullable: true })
  backImage: string;

  @ApiProperty({ description: 'Order in the deck' })
  @Column({ default: 0 })
  order: number;

  @ApiProperty({ description: 'Deck ID' })
  @Column()
  deckId: string;

  @ManyToOne(() => FlashcardDeck, (deck) => deck.cards, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deckId' })
  deck: FlashcardDeck;

  @Column({ nullable: true })
  createdBy: string;

  @Column({ nullable: true })
  updatedBy: string;
}
