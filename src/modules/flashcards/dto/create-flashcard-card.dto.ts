import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateFlashcardCardDto {
  @ApiProperty({
    description: 'Front text content',
    example: 'What is photosynthesis?',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  frontText: string;

  @ApiProperty({
    description: 'Front image URL',
    required: false,
    example: 'https://cdn.example.com/images/photosynthesis-diagram.jpg',
  })
  @IsString()
  @IsOptional()
  frontImage?: string;

  @ApiProperty({
    description: 'Back text content',
    example:
      'Photosynthesis is the process by which green plants and some other organisms use sunlight to synthesize foods with the help of chlorophyll.',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  backText: string;

  @ApiProperty({
    description: 'Back image URL',
    required: false,
    example: 'https://cdn.example.com/images/photosynthesis-formula.jpg',
  })
  @IsString()
  @IsOptional()
  backImage?: string;

  @ApiProperty({
    description: 'Order in the deck',
    required: false,
    example: 1,
  })
  @IsOptional()
  order?: number;

  @ApiProperty({
    description: 'Deck ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  deckId: string;
}
