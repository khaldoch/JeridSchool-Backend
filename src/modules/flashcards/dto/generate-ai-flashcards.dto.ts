import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  IsOptional,
  IsInt,
  Min,
  Max,
} from 'class-validator';

export class GenerateAiFlashcardsDto {
  @ApiProperty({
    description: 'The topic for flashcard generation',
    example: 'Photosynthesis in plants',
  })
  @IsString()
  @IsNotEmpty()
  topic: string;

  @ApiProperty({
    description: 'Number of cards to generate',
    example: 5,
    minimum: 1,
    maximum: 20,
  })
  @IsInt()
  @Min(1)
  @Max(20)
  numCards: number;

  @ApiProperty({
    description: 'UUID of the deck to add cards to (optional)',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  deckId?: string;
}
