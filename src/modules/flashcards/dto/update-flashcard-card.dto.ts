import { PartialType } from '@nestjs/swagger';
import { CreateFlashcardCardDto } from './create-flashcard-card.dto';
import { IsOptional, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateFlashcardCardDto extends PartialType(
  CreateFlashcardCardDto,
) {
  @ApiProperty({
    description: 'Deck ID',
    required: false,
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  override deckId?: string;
}
