import { ApiProperty } from '@nestjs/swagger';

export class TimetableEntryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  className: string;

  @ApiProperty()
  subject: string;

  @ApiProperty()
  day: string;

  @ApiProperty()
  timeSlot: string;

  @ApiProperty()
  teacherId: string;

  @ApiProperty()
  classroomId: string;
}
