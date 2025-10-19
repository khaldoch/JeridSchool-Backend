import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateTeacherStudentChatDto {
  @ApiProperty({ description: 'Student ID to chat with' })
  @IsUUID('4')
  @IsNotEmpty()
  studentId: string;

  @ApiProperty({ description: 'Initial message to send to the student' })
  @IsString()
  @IsNotEmpty()
  initialMessage: string;
}
