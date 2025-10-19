import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional } from 'class-validator';

export class SendMessageDto {
  @ApiProperty({ description: 'Message content' })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiProperty({ description: 'Conversation ID' })
  @IsUUID('4')
  conversationId: string;

  @ApiProperty({ description: 'File name (when sending file)' })
  @IsString()
  @IsOptional()
  fileName?: string;

  @ApiProperty({ description: 'File path (when sending file)' })
  @IsString()
  @IsOptional()
  filePath?: string;

  @ApiProperty({ description: 'File size (when sending file)' })
  @IsOptional()
  fileSize?: number;

  @ApiProperty({ description: 'MIME type (when sending file)' })
  @IsString()
  @IsOptional()
  mimeType?: string;

  @ApiProperty({ description: 'Message type' })
  @IsString()
  @IsOptional()
  messageType?: 'text' | 'file' | 'image';
}
