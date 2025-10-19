import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsUUID, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class CardOrderItem {
  @ApiProperty({
    description: 'Card ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  id: string;

  @ApiProperty({
    description: 'New order position',
    example: 1,
  })
  @IsNotEmpty()
  order: number;
}

export class ReorderCardsDto {
  @ApiProperty({
    description: 'Cards with their new order positions',
    type: [CardOrderItem],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CardOrderItem)
  cards: CardOrderItem[];
}
