import { PartialType } from '@nestjs/mapped-types';
import { CreateGradeDto } from './create-grade.dto';

export class UpdateGradeDto extends PartialType(CreateGradeDto) {
  // The establishmentId will be set automatically by middleware
  // No need to include it in the DTO
}
