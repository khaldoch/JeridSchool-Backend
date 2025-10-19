import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsNotEmpty } from 'class-validator';

export class SendMessageWithFileDto {
  @ApiProperty({ description: 'Message content (optional when file is provided)' })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiProperty({ description: 'Conversation ID' })
  @IsUUID('4')
  conversationId: string;

  @ApiProperty({ 
    description: 'File attachment', 
    type: 'string', 
    format: 'binary',
    required: false 
  })
  @IsOptional()
  file?: any;
}