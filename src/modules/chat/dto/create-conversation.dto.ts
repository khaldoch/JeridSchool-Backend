import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateConversationDto {
  @ApiProperty({
    description: 'Conversation name (optional for private chats)',
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ description: 'Whether this is a group chat' })
  @IsBoolean()
  @IsOptional()
  isGroupChat?: boolean;

  @ApiProperty({ description: 'IDs of participants in the conversation' })
  @IsArray()
  @IsUUID('4', { each: true })
  participantIds: string[];
}
