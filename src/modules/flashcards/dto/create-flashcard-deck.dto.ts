import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { DeckVisibility } from '../entities/flashcard-deck.entity';

export class CreateFlashcardDeckDto {
  @ApiProperty({
    description: 'Deck name',
    example: 'Biology 101',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({
    description: 'Visibility setting',
    enum: DeckVisibility,
    default: DeckVisibility.PRIVATE,
    example: 'private',
  })
  @IsEnum(DeckVisibility)
  @IsOptional()
  visibility?: DeckVisibility = DeckVisibility.PRIVATE;
}
