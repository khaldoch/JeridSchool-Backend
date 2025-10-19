import { PartialType } from '@nestjs/swagger';
import { CreateClassroomDto } from './create-classroom.dto';
import { IsOptional } from 'class-validator';

export class UpdateClassroomDto extends PartialType(CreateClassroomDto) {
  @IsOptional()
  updatedBy?: string;
}
