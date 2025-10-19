import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class CreateGradeDto {
  @ApiProperty({ description: 'The name of the grade', example: 'Grade 10' })
  @IsString()
  @IsNotEmpty()
  name: string;

  // The establishmentId will be set automatically by middleware
  // No need to include it in the DTO

  @ApiProperty({
    description: 'The ID of the user who created the grade',
    example: 'user-uuid-1234',
    nullable: true,
  })
  createdBy?: string;
  @ApiProperty({
    description: 'The ID of the user who updated the grade',
    example: 'user-uuid-1234',
    nullable: true,
  })
  updatedBy?: string;
}
