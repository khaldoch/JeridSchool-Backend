import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { CollectionVisibility } from '../entities/notes-collection.entity';

export class CreateNotesCollectionDto {
  @ApiProperty({
    description: 'Collection name',
    example: 'Biology Notes',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({
    description: 'Visibility setting',
    enum: CollectionVisibility,
    default: CollectionVisibility.PRIVATE,
    example: 'private',
  })
  @IsEnum(CollectionVisibility)
  @IsOptional()
  visibility?: CollectionVisibility = CollectionVisibility.PRIVATE;

  @ApiProperty({
    description: 'Topic or subject of the collection',
    example: 'Biology',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  topic?: string;
}
