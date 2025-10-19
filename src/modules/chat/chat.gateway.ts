import {
  WebSocketGateway,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(ChatGateway.name);
  private userSockets: Map<string, string[]> = new Map();

  @WebSocketServer()
  server: Server;

  constructor(private readonly chatService: ChatService) {}

  afterInit() {
    this.logger.log('WebSocket Gateway initialized');
  }

  handleConnection(client: Socket) {
    try {
      // Extract token from auth
      const token = client.handshake.auth.token;
      const userData = client.handshake.auth.userData || {};

      if (!token) {
        this.logger.warn(`Client connected without token: ${client.id}`);
        client.emit('error', {
          message: 'Authentication required',
          code: 'AUTH_REQUIRED',
        });
        return;
      }

      // Extract user ID from token or userData
      let userId = userData.userId;
      let userRole = userData.role;

      // If we don't have userId in userData, try to extract from token
      if (!userId) {
        try {
          // Simple JWT parsing (token is in format header.payload.signature)
          const parts = token.split('.');
          if (parts.length === 3) {
            const payload = JSON.parse(
              Buffer.from(parts[1], 'base64').toString(),
            );
            userId = payload.sub || payload.id || payload.userId;
            userRole = payload.role;

            this.logger.log(`Extracted user ID ${userId} from token`);
          }
        } catch (tokenError) {
          this.logger.error(
            `Error extracting data from token: ${tokenError.message}`,
          );
        }
      }

      if (!userId) {
        this.logger.warn(
          `Client connected with token but no user ID could be extracted: ${client.id}`,
        );
        client.emit('error', {
          message: 'Invalid user data',
          code: 'INVALID_USER_DATA',
        });
        return;
      }

      // Store user data in socket for later use
      client.data = {
        user: {
          id: userId,
          role: userRole,
        },
        lastReadTimes: {},
      };

      // Add to user sockets map
      const existingSockets = this.userSockets.get(userId) || [];
      this.userSockets.set(userId, [...existingSockets, client.id]);

      // Join user's personal room
      const userRoom = `user-${userId}`;
      client.join(userRoom);

      // Log connection
      this.logger.debug(
        `Client connected: ${client.id}, User: ${userId}, Role: ${userRole || 'unknown'}`,
      );

      // Load user's conversations
      this.loadUserConversations(userId, client);

      // Emit connection success
      client.emit('connected', { userId });
    } catch (error) {
      this.logger.error(`Error in handleConnection: ${error.message}`);
      client.emit('error', {
        message: 'Authentication failed',
        code: 'AUTH_FAILED',
      });
    }
  }

  private async loadUserConversations(userId: string, client: Socket) {
    try {
      const conversations = await this.chatService.getUserConversations(userId);

      // Join all conversation rooms
      conversations.forEach((conversation) => {
        const room = `conversation-${conversation.id}`;
        client.join(room);
        this.logger.debug(`User ${userId} joined room: ${room}`);
      });

      // Send conversations to the user
      client.emit('conversationsLoaded', conversations);
    } catch (error) {
      this.logger.error(
        `Error loading conversations for user ${userId}:`,
        error,
      );
      client.emit('error', { message: 'Failed to load conversations' });
    }
  }

  handleDisconnect(client: Socket) {
    try {
      const userId = client.data?.user?.id;

      if (userId) {
        const existingSockets = this.userSockets.get(userId) || [];
        this.userSockets.set(
          userId,
          existingSockets.filter((id) => id !== client.id),
        );
        this.logger.debug(`Client disconnected: ${client.id}, User: ${userId}`);
      } else {
        this.logger.debug(
          `Client disconnected: ${client.id}, No user ID found`,
        );
      }
    } catch (error) {
      this.logger.error(`Error in handleDisconnect: ${error.message}`);
    }
  }

  @SubscribeMessage('joinTeacherStudentChat')
  handleJoinTeacherStudentChat(
    @MessageBody() data: { userId: string; role: string },
    @ConnectedSocket() client: Socket,
  ) {
    const room = `user-${data.userId}`;
    client.join(room);
    this.logger.debug(`User ${data.userId} joined room: ${room}`);
    return { status: 'success', message: `Joined ${room}` };
  }

  @SubscribeMessage('joinConversation')
  async handleJoinConversation(
    @MessageBody() data: { conversationId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const userId = client.data.user?.id;
      if (!userId) {
        this.logger.warn('User not authenticated for joinConversation');
        client.emit('error', {
          message: 'Authentication required',
          code: 'AUTH_REQUIRED',
        });
        return;
      }

      this.logger.log(
        `User ${userId} attempting to join conversation ${data.conversationId}`,
      );

      try {
        // Try to get the conversation and add the user if needed
        const conversation = await this.chatService.getConversationById(
          data.conversationId,
          userId,
        );

        // Join the socket room for this conversation
        client.join(data.conversationId);

        // Send the conversation data to the client
        client.emit('conversationJoined', {
          conversation,
          message: 'Successfully joined conversation',
        });

        this.logger.log(
          `User ${userId} successfully joined conversation ${data.conversationId}`,
        );
      } catch (error) {
        // Handle specific errors
        if (error instanceof ForbiddenException) {
          this.logger.warn(
            `Permission denied: User ${userId} is not a participant in conversation ${data.conversationId}`,
          );

          // Emit a specific permission error event with the conversation ID
          // This allows the client to handle this specific case differently
          client.emit('permissionError', {
            conversationId: data.conversationId,
            message: 'You are not a participant in this conversation',
            code: 'NOT_PARTICIPANT',
          });

          // Also emit a general error for backward compatibility
          client.emit('error', {
            message: 'You are not a participant in this conversation',
            code: 'NOT_PARTICIPANT',
          });
          return;
        }

        if (error instanceof NotFoundException) {
          this.logger.warn(`Conversation ${data.conversationId} not found`);
          client.emit('error', {
            message: 'Conversation not found',
            code: 'CONVERSATION_NOT_FOUND',
          });
          return;
        }

        // Handle any other errors
        this.logger.error(
          `Error joining conversation ${data.conversationId}: ${error.message}`,
        );
        client.emit('error', {
          message: 'Failed to join conversation',
          code: 'JOIN_FAILED',
        });
      }
    } catch (outerError) {
      // Catch any unexpected errors to prevent socket disconnection
      this.logger.error(
        `Unexpected error in joinConversation: ${outerError.message}`,
      );
      client.emit('error', {
        message: 'An unexpected error occurred',
        code: 'UNEXPECTED_ERROR',
      });
    }
  }

  @SubscribeMessage('teacherInitiateChat')
  async handleTeacherInitiateChat(
    @MessageBody()
    data: { teacherId: string; studentId: string; initialMessage: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      this.logger.debug('Initiating chat between teacher and student');
      this.logger.debug(
        `Teacher ID: ${data.teacherId}, Student ID: ${data.studentId}`,
      );

      if (!data.teacherId || !data.studentId) {
        throw new Error('Teacher ID and Student ID are required');
      }

      // Get teacher and student data
      const teacher = await this.chatService['userRepository'].findOne({
        where: { id: data.teacherId },
      });

      const student = await this.chatService['userRepository'].findOne({
        where: { id: data.studentId },
      });

      if (!teacher) {
        throw new Error('Teacher not found');
      }

      if (!student) {
        throw new Error('Student not found');
      }

      // Generate a temporary ID for immediate feedback
      const tempId = `temp-${Date.now()}`;

      // Join the temporary room
      const tempRoom = `temp-conversation-${tempId}`;
      client.join(tempRoom);

      // Emit a temporary conversation to the client for immediate feedback
      const tempConversation = {
        id: tempId,
        participants: [teacher, student],
        messages: [],
        isTemporary: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: data.teacherId,
      };

      client.emit('chatInitiated', { conversation: tempConversation });

      // Check if a conversation already exists
      this.logger.debug('Checking for existing conversation');
      const existingConversation =
        await this.chatService.findPrivateConversation(
          data.teacherId,
          data.studentId,
        );

      let conversation;
      if (existingConversation) {
        this.logger.debug(
          `Found existing conversation: ${existingConversation.id}`,
        );
        conversation = existingConversation;

        // Send the initial message if provided
        if (data.initialMessage) {
          try {
            this.logger.debug(
              `Sending initial message from teacher ${data.teacherId}`,
            );

            const message = await this.chatService.sendMessage(
              {
                content: data.initialMessage,
                conversationId: conversation.id,
              },
              data.teacherId, // Explicitly pass the teacherId as senderId
            );

            this.logger.debug(
              `Initial message sent successfully: ${JSON.stringify(message)}`,
            );

            // Update the conversation with the new message
            conversation = await this.chatService.getConversationById(
              conversation.id,
              data.teacherId,
            );

            // Notify about the new message
            const room = `conversation-${conversation.id}`;
            this.server.to(room).emit('newMessage', {
              ...message,
              senderId: data.teacherId, // Ensure senderId is included
              temporary: false,
              error: false,
            });
          } catch (messageError) {
            this.logger.error(
              `Error sending initial message: ${messageError.message}`,
            );
            this.logger.error(messageError.stack);
            // Continue with the conversation even if message sending fails
          }
        }
      } else {
        // Create a new conversation through the service
        this.logger.debug('Creating new teacher-student conversation');
        try {
          conversation = await this.chatService.createTeacherStudentChat(
            data.teacherId,
            data.studentId,
            data.initialMessage,
          );

          this.logger.debug(
            `New conversation created: ${JSON.stringify(conversation)}`,
          );
        } catch (createError) {
          this.logger.error(
            `Error creating conversation: ${createError.message}`,
          );
          this.logger.error(createError.stack);
          throw new Error(
            `Failed to create conversation: ${createError.message}`,
          );
        }
      }

      // Join the conversation room
      const room = `conversation-${conversation.id}`;
      client.join(room);
      this.logger.debug(`Teacher joined room: ${room}`);

      // Emit the chat initiated event to the teacher with the real conversation
      client.emit('chatInitiated', {
        conversation,
        replaceTempId: tempId, // Tell the client to replace the temp ID with the real one
      });

      // Notify the student
      const studentRoom = `user-${data.studentId}`;
      this.server.to(studentRoom).emit('newTeacherChat', {
        conversation,
        lastMessage: conversation.messages?.[conversation.messages.length - 1],
      });

      return {
        status: 'success',
        conversation,
      };
    } catch (error) {
      this.logger.error(`Error initiating chat: ${error.message}`);
      this.logger.error(error.stack);
      client.emit('error', { message: error.message });
      return { status: 'error', message: error.message };
    }
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @MessageBody()
    data: { 
      userId: string; 
      content: string; 
      conversationId: string;
      fileName?: string;
      filePath?: string;
      fileSize?: number;
      mimeType?: string;
      messageType?: 'text' | 'file' | 'image';
    },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      // Log the incoming message data for debugging
      this.logger.debug(`Received message data: ${JSON.stringify(data)}`);

      if (!data.userId) {
        this.logger.error('Missing userId in message data');
        client.emit('error', { message: 'User ID is required' });
        return { status: 'error', message: 'User ID is required' };
      }

      // Check if this is a temporary conversation ID
      if (data.conversationId.startsWith('temp-')) {
        this.logger.debug(
          `Handling message for temporary conversation: ${data.conversationId}`,
        );

        // Get user data
        const user = await this.chatService['userRepository'].findOne({
          where: { id: data.userId },
        });

        if (!user) {
          throw new Error('User not found');
        }

        // For temporary conversations, we need to create a real conversation first
        // Emit a temporary message to the client for immediate feedback
        const tempMessageId = `temp-${Date.now()}`;
        client.emit('newMessage', {
          id: tempMessageId,
          content: data.content,
          sender: user,
          senderId: data.userId, // Ensure senderId is set
          conversationId: data.conversationId,
          createdAt: new Date().toISOString(),
          isRead: false,
          temporary: true,
          error: false,
        });

        // Log the attempt to send a message in a temporary conversation
        this.logger.debug(
          `Attempting to create a real conversation for temporary ID: ${data.conversationId}`,
        );

        return {
          status: 'pending',
          message: 'Message queued for sending after conversation creation',
        };
      }

      // Normal flow for existing conversations
      this.logger.debug(`Sending message with userId: ${data.userId}`);

      const message = await this.chatService.sendMessage(
        {
          content: data.content,
          conversationId: data.conversationId,
          fileName: data.fileName,
          filePath: data.filePath,
          fileSize: data.fileSize,
          mimeType: data.mimeType,
          messageType: data.messageType,
        },
        data.userId, // Explicitly pass the userId
      );

      this.logger.debug(
        `Message saved successfully: ${JSON.stringify(message)}`,
      );

      const room = `conversation-${data.conversationId}`;
      this.server.to(room).emit('newMessage', {
        ...message,
        senderId: data.userId, // Ensure senderId is included in the emitted message
        temporary: false,
        error: false,
      });

      // Notify other participants
      const conversation = await this.chatService.getConversationById(
        data.conversationId,
        data.userId,
      );

      conversation.participants.forEach((participant) => {
        if (participant.id !== data.userId) {
          const userRoom = `user-${participant.id}`;
          this.server.to(userRoom).emit('conversationUpdated', {
            conversationId: data.conversationId,
            lastMessage: {
              ...message,
              senderId: data.userId, // Ensure senderId is included
            },
          });
        }
      });

      return { status: 'success', message };
    } catch (error) {
      this.logger.error(`Error sending message: ${error.message}`);
      this.logger.error(error.stack);
      client.emit('error', { message: error.message });
      return { status: 'error', message: error.message };
    }
  }
}
