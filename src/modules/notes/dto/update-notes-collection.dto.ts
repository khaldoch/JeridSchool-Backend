import { PartialType } from '@nestjs/swagger';
import { CreateNotesCollectionDto } from './create-notes-collection.dto';

export class UpdateNotesCollectionDto extends PartialType(
  CreateNotesCollectionDto,
) {}
