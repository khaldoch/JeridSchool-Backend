import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
  Patch,
  HttpException,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiConsumes,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import * as FormData from 'form-data';
import axios from 'axios';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { Public } from '../../auth/decorators/public.decorator';
import { ChatService } from './chat.service';
import { SendMessageDto } from './dto/send-message.dto';
import { SendMessageWithFileDto } from './dto/send-message-with-file.dto';
import { CreateTeacherStudentChatDto } from './dto/create-teacher-student-chat.dto';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';
import { ForbiddenException } from '@nestjs/common';

@ApiTags('chat')
@Controller('chat')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('create-conversation')
  @ApiOperation({ summary: 'Create a new conversation' })
  async createConversation(
    @Request() req,
    @Body()
    createConversationDto: {
      participantIds: string[];
      isGroupChat: boolean;
      name?: string;
    },
  ) {
    try {
      // Make a copy of the participantIds array to avoid modifying the original
      const participantIds = [...createConversationDto.participantIds];

      // Ensure the current user is included in participants
      if (!participantIds.includes(req.user.id)) {
        participantIds.push(req.user.id);
      }

      // Check if conversation already exists between two users
      if (participantIds.length === 2 && !createConversationDto.isGroupChat) {
        // First check by participants
        const existingConversation =
          await this.chatService.findPrivateConversation(
            participantIds[0],
            participantIds[1],
          );

        if (existingConversation) {
          console.log(
            'Found existing conversation by participants:',
            existingConversation.id,
          );
          return existingConversation;
        }

        // If not found by participants, try to find by name
        if (createConversationDto.name) {
          const existingConversationByName =
            await this.chatService.findConversationByName(
              createConversationDto.name,
              req.user.id,
            );

          if (existingConversationByName) {
            console.log(
              'Found existing conversation by name:',
              existingConversationByName.id,
            );
            return existingConversationByName;
          }
        }
      }

      // Create new conversation with the updated participantIds
      const conversation = await this.chatService.createConversation({
        name: createConversationDto.name || '',
        isGroupChat: createConversationDto.isGroupChat,
        participantIds: participantIds,
        createdBy: req.user.id,
      });

      return conversation;
    } catch (error: any) {
      throw new HttpException(
        error.message || 'Failed to create conversation',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('conversations')
  @ApiOperation({ summary: 'Get all conversations for the current user' })
  async getUserConversations(@Request() req): Promise<Conversation[]> {
    return this.chatService.getUserConversations(req.user.id);
  }

  @Get('conversations/unread')
  @ApiOperation({ summary: 'Get unread message counts for all conversations' })
  async getUnreadMessages(
    @Request() req,
  ): Promise<{ conversationId: string; count: number }[]> {
    try {
      return await this.chatService.getUnreadMessages(req.user.id);
    } catch (error) {
      throw new HttpException(
        error.message || 'Failed to get unread messages',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('conversations/:id')
  @ApiOperation({ summary: 'Get a conversation by ID' })
  async getConversationById(
    @Param('id') id: string,
    @Request() req,
  ): Promise<Conversation> {
    return this.chatService.getConversationById(id, req.user.id);
  }

  @Post('messages')
  @ApiOperation({ summary: 'Send a message in a conversation' })
  async sendMessage(
    @Body() sendMessageDto: SendMessageDto,
    @Request() req,
  ): Promise<Message> {
    return this.chatService.sendMessage(sendMessageDto, req.user.id);
  }

  @Post('test-upload')
  @ApiOperation({ summary: 'Test file upload without interceptor' })
  async testUpload(@Request() req, @Body() body: any): Promise<any> {
    console.log('=== SIMPLE UPLOAD TEST ===');
    console.log('Headers:', req.headers);
    console.log('Body:', body);
    return {
      message: 'Upload test endpoint hit',
      contentType: req.headers['content-type'],
      bodyKeys: Object.keys(body || {}),
      user: req.user?.id,
    };
  }

  @Get('debug/env')
  @Public()
  @ApiOperation({ summary: 'Debug environment variables (production safe)' })
  async debugEnv(): Promise<any> {
    return {
      nodeEnv: process.env.NODE_ENV,
      hasCdnToken: !!process.env.CDN_TOKEN,
      cdnTokenLength: process.env.CDN_TOKEN?.length || 0,
      hasDbHost: !!process.env.DB_HOST,
      hasJwtSecret: !!process.env.JWT_SECRET,
      hasMailgunKey: !!process.env.MAILGUN_API_KEY,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('dev/messages/with-file')
  @Public()
  @ApiOperation({ summary: 'Development-only file upload endpoint (bypasses auth)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: (req, file, cb) => {
        const allowedMimes = [
          'image/jpeg',
          'image/png',
          'image/gif',
          'image/webp',
          'application/pdf',
          'text/plain',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        ];

        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error('File type not allowed'), false);
        }
      },
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
      },
    }),
  )
  async devSendMessageWithFile(
    @Body() sendMessageWithFileDto: any,
    @UploadedFile() file: Express.Multer.File,
    @Request() req,
  ): Promise<any> {
    // Only allow in development
    if (process.env.NODE_ENV === 'production') {
      throw new HttpException(
        'This endpoint is only available in development',
        HttpStatus.FORBIDDEN,
      );
    }

    console.log('=== DEV FILE UPLOAD DEBUG ===');
    console.log('File:', file ? { name: file.originalname, size: file.size, type: file.mimetype } : 'No file');
    console.log('DTO:', sendMessageWithFileDto);

    if (!file) {
      throw new HttpException(
        'File is required for testing',
        HttpStatus.BAD_REQUEST,
      );
    }

    try {
      console.log('Uploading file to CDN...');
      
      // Upload file to CDN
      const formData = new FormData();
      formData.append('file', file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype,
      });

      console.log('CDN_TOKEN exists:', !!process.env.CDN_TOKEN);
      console.log('File buffer size:', file.buffer?.length || 0);

      const cdnResponse = await axios.post(
        'https://cdn.jeridschool.tech/upload',
        formData,
        {
          headers: {
            ...formData.getHeaders(),
            Authorization: `Bearer ${process.env.CDN_TOKEN}`,
          },
          timeout: 30000,
        },
      );

      console.log('CDN Response:', cdnResponse.status, cdnResponse.data);

      if (cdnResponse.data.success) {
        const fileUrl = cdnResponse.data.data.url;
        const fileSize = cdnResponse.data.data.size;
        const mimeType = cdnResponse.data.data.mime_type;
        
        console.log('File uploaded successfully:', { fileUrl, fileSize, mimeType });
        
        return {
          success: true,
          message: 'File uploaded successfully to CDN',
          data: {
            fileName: file.originalname,
            filePath: fileUrl,
            fileSize: fileSize,
            mimeType: mimeType,
            originalSize: file.size,
          }
        };
      } else {
        console.error('CDN upload failed:', cdnResponse.data);
        throw new Error('CDN upload failed: ' + JSON.stringify(cdnResponse.data));
      }
    } catch (error) {
      console.error('File upload error:', error);
      console.error('Error stack:', error.stack);
      
      let errorMessage = 'File upload failed';
      if (error.response) {
        errorMessage += `: CDN responded with ${error.response.status} - ${JSON.stringify(error.response.data)}`;
      } else if (error.message) {
        errorMessage += `: ${error.message}`;
      }
      
      throw new HttpException(
        errorMessage,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('messages/with-file')
  @ApiOperation({ summary: 'Send a message with file attachment' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: (req, file, cb) => {
        // Allow common file types
        const allowedMimes = [
          'image/jpeg',
          'image/png',
          'image/gif',
          'image/webp',
          'application/pdf',
          'text/plain',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        ];

        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error('File type not allowed'), false);
        }
      },
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
      },
    }),
  )
  async sendMessageWithFile(
    @Body() sendMessageWithFileDto: SendMessageWithFileDto,
    @UploadedFile() file: Express.Multer.File,
    @Request() req,
  ): Promise<Message> {
    console.log('=== FILE UPLOAD DEBUG ===');
    console.log('User:', req.user ? { id: req.user.id, role: req.user.role } : 'No user');
    console.log('File:', file ? { name: file.originalname, size: file.size, type: file.mimetype } : 'No file');
    console.log('DTO:', sendMessageWithFileDto);

    if (!file && !sendMessageWithFileDto.content) {
      throw new HttpException(
        'Either file or message content is required',
        HttpStatus.BAD_REQUEST,
      );
    }

    try {
      let fileUrl = null;
      let fileSize = 0;
      let mimeType = null;

      if (file) {
        console.log('Uploading file to CDN...');
        
        // Upload file to your CDN
        const formData = new FormData();
        formData.append('file', file.buffer, {
          filename: file.originalname,
          contentType: file.mimetype,
        });

        console.log('CDN_TOKEN exists:', !!process.env.CDN_TOKEN);
        console.log('File buffer size:', file.buffer?.length || 0);

        const cdnResponse = await axios.post(
          'https://cdn.jeridschool.tech/upload',
          formData,
          {
            headers: {
              ...formData.getHeaders(),
              Authorization: `Bearer ${process.env.CDN_TOKEN}`,
            },
            timeout: 30000,
          },
        );

        console.log('CDN Response:', cdnResponse.status, cdnResponse.data);

        if (cdnResponse.data.success) {
          fileUrl = cdnResponse.data.data.url;
          fileSize = cdnResponse.data.data.size;
          mimeType = cdnResponse.data.data.mime_type;
          console.log('File uploaded successfully:', { fileUrl, fileSize, mimeType });
        } else {
          console.error('CDN upload failed:', cdnResponse.data);
          throw new Error('CDN upload failed: ' + JSON.stringify(cdnResponse.data));
        }
      }

      const sendMessageDto: SendMessageDto = {
        conversationId: sendMessageWithFileDto.conversationId,
        content: sendMessageWithFileDto.content || '',
        fileName: file?.originalname,
        filePath: fileUrl,
        fileSize: fileSize || file?.size,
        mimeType: mimeType || file?.mimetype,
      };

      console.log('Sending message with file data:', sendMessageDto);
      const result = await this.chatService.sendMessage(sendMessageDto, req.user.id);
      console.log('Message sent successfully:', result.id);
      
      return result;
    } catch (error) {
      console.error('File upload error:', error);
      console.error('Error stack:', error.stack);
      
      // Provide more detailed error information
      let errorMessage = 'File upload failed';
      if (error.response) {
        errorMessage += `: CDN responded with ${error.response.status} - ${JSON.stringify(error.response.data)}`;
      } else if (error.message) {
        errorMessage += `: ${error.message}`;
      }
      
      throw new HttpException(
        errorMessage,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('conversations/:id/messages')
  @ApiOperation({ summary: 'Send a message to a specific conversation' })
  async sendMessageToConversation(
    @Param('id') conversationId: string,
    @Body() messageData: { content: string },
    @Request() req,
  ): Promise<Message> {
    // Create a SendMessageDto from the path parameter and body
    const sendMessageDto: SendMessageDto = {
      conversationId,
      content: messageData.content,
    };

    return this.chatService.sendMessage(sendMessageDto, req.user.id);
  }

  @Patch('conversations/:id/read')
  @ApiOperation({ summary: 'Mark all messages in a conversation as read' })
  async markMessagesAsRead(
    @Param('id') id: string,
    @Request() req,
  ): Promise<void> {
    try {
      await this.chatService.markMessagesAsRead(id, req.user.id);
      return;
    } catch (error) {
      throw new HttpException(
        error.message || 'Failed to mark messages as read',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('teacher-student')
  @ApiOperation({ summary: 'Create a new teacher-student chat' })
  async createTeacherStudentChat(
    @Body() createTeacherStudentChatDto: CreateTeacherStudentChatDto,
    @Request() req,
  ): Promise<Conversation> {
    return this.chatService.createTeacherStudentChat(
      req.user.id,
      createTeacherStudentChatDto.studentId,
      createTeacherStudentChatDto.initialMessage,
    );
  }

  @Get('teacher-student')
  @ApiOperation({
    summary: 'Get all teacher-student conversations for the current user',
  })
  async getTeacherStudentConversations(
    @Request() req,
  ): Promise<Conversation[]> {
    if (req.user.role === 'Teacher') {
      const conversations =
        await this.chatService.getTeacherStudentConversations(req.user.id);
      return conversations;
    } else if (req.user.role === 'Student') {
      const conversations =
        await this.chatService.getStudentTeacherConversations(req.user.id);
      return conversations;
    } else {
      throw new ForbiddenException(
        'Only teachers and students can access this endpoint',
      );
    }
  }

  @Get('recent-contacts')
  @ApiOperation({ summary: 'Get recent contacts for the current user' })
  async getRecentContacts(@Request() req): Promise<any[]> {
    const conversations = await this.chatService.getUserConversations(
      req.user.id,
    );

    // Extract unique contacts from conversations
    const contacts = new Map();
    conversations.forEach((conv) => {
      conv.participants.forEach((participant) => {
        if (participant.id !== req.user.id) {
          contacts.set(participant.id, {
            id: participant.id,
            firstname: participant.firstname,
            lastname: participant.lastname,
            role: participant.role,
            lastInteraction: conv.updatedAt,
          });
        }
      });
    });

    // Convert to array and sort by last interaction
    return Array.from(contacts.values()).sort(
      (a, b) =>
        new Date(b.lastInteraction).getTime() -
        new Date(a.lastInteraction).getTime(),
    );
  }

  @Get('active-chats')
  @ApiOperation({ summary: 'Get active chats for the current user' })
  async getActiveChats(@Request() req): Promise<Conversation[]> {
    const conversations = await this.chatService.getUserConversations(
      req.user.id,
    );

    // Filter and sort conversations with recent activity (last 24 hours)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return conversations
      .filter((conv) => new Date(conv.updatedAt) > twentyFourHoursAgo)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
  }

  @Get('available-users')
  @ApiOperation({ summary: 'Get users available for chat' })
  async getAvailableUsers(@Request() req): Promise<any[]> {
    try {
      const currentUserId = req.user.id;
      const currentUserRole = req.user.role;

      // Get users based on role
      let availableUsers = [];

      if (currentUserRole === 'Teacher') {
        // Teachers can chat with students and other teachers
        availableUsers =
          await this.chatService.getAvailableUsersForTeacher(currentUserId);
      } else if (currentUserRole === 'Student') {
        // Students can chat with teachers and other students
        availableUsers =
          await this.chatService.getAvailableUsersForStudent(currentUserId);
      } else if (currentUserRole === 'Parent') {
        // Parents can chat with teachers of their children
        availableUsers =
          await this.chatService.getAvailableUsersForParent(currentUserId);
      } else if (
        currentUserRole === 'Admin' ||
        currentUserRole === 'SuperAdmin'
      ) {
        // Admins can chat with everyone
        availableUsers =
          await this.chatService.getAvailableUsersForAdmin(currentUserId);
      }

      return availableUsers;
    } catch (error) {
      throw new HttpException(
        error.message || 'Failed to get available users',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
