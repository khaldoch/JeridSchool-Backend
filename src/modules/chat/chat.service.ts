import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';
import { UserEntity } from '../../gloabal/UserEntity';
import { SendMessageDto } from './dto/send-message.dto';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    @InjectRepository(Conversation)
    private conversationRepository: Repository<Conversation>,
    @InjectRepository(UserEntity)
    private userRepository: Repository<UserEntity>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
  ) {}

  async createConversation(data: {
    name: string;
    isGroupChat: boolean;
    participantIds: string[];
    createdBy: string;
  }) {
    try {
      this.logger.log(
        `Creating conversation with participants: ${data.participantIds.join(', ')}`,
      );

      // Ensure the creator is included in participants
      if (!data.participantIds.includes(data.createdBy)) {
        data.participantIds.push(data.createdBy);
        this.logger.log(`Added creator ${data.createdBy} to participants`);
      }

      // Find all participants
      const participants = await this.userRepository.findByIds(
        data.participantIds,
      );

      if (participants.length !== data.participantIds.length) {
        this.logger.warn(
          `Not all participants were found. Expected ${data.participantIds.length}, found ${participants.length}`,
        );
        // Log which participants were not found
        const foundIds = participants.map((p) => p.id);
        const missingIds = data.participantIds.filter(
          (id) => !foundIds.includes(id),
        );
        this.logger.warn(`Missing participants: ${missingIds.join(', ')}`);
      }

      // Create the conversation with participants
      const conversation = this.conversationRepository.create({
        name: data.name,
        isGroupChat: data.isGroupChat,
        createdBy: data.createdBy,
        createdAt: new Date(),
        updatedAt: new Date(),
        participants: participants,
      });

      // Save the conversation with participants
      const savedConversation =
        await this.conversationRepository.save(conversation);

      this.logger.log(`Created conversation with ID: ${savedConversation.id}`);

      // Return the full conversation with participants
      return this.getConversationById(savedConversation.id, data.createdBy);
    } catch (error) {
      this.logger.error(`Error creating conversation: ${error.message}`);
      throw new Error('Failed to create conversation: ' + error.message);
    }
  }

  async findPrivateConversation(
    userOneId: string,
    userTwoId: string,
  ): Promise<Conversation | null> {
    try {
      this.logger.log(
        `Finding private conversation between users ${userOneId} and ${userTwoId}`,
      );

      // First try to find by participants (most reliable method)
      const query = this.conversationRepository
        .createQueryBuilder('conversation')
        .leftJoinAndSelect('conversation.participants', 'participants')
        .leftJoinAndSelect('conversation.messages', 'messages')
        .leftJoinAndSelect('messages.sender', 'sender')
        .where('conversation.isGroupChat = :isGroupChat', {
          isGroupChat: false,
        })
        .andWhere((qb) => {
          const subQuery = qb
            .subQuery()
            .select('c.id')
            .from(Conversation, 'c')
            .innerJoin('c.participants', 'p1')
            .innerJoin('c.participants', 'p2')
            .where('p1.id = :userOneId')
            .andWhere('p2.id = :userTwoId')
            .getQuery();
          return `conversation.id IN ${subQuery}`;
        })
        .setParameter('userOneId', userOneId)
        .setParameter('userTwoId', userTwoId);

      const conversation = await query.getOne();

      if (conversation) {
        this.logger.log(
          `Found conversation by participants: ${conversation.id}`,
        );
        return conversation;
      }

      // If not found by participants, try to find by name pattern
      // Get user details to construct possible name patterns
      const userOne = await this.userRepository.findOne({
        where: { id: userOneId },
      });
      const userTwo = await this.userRepository.findOne({
        where: { id: userTwoId },
      });

      if (!userOne || !userTwo) {
        this.logger.warn('Could not find one or both users');
        return null;
      }

      // Create possible name patterns (sorted alphabetically as the frontend does)
      const nameOne = `${userOne.firstname} ${userOne.lastname}`;
      const nameTwo = `${userTwo.firstname} ${userTwo.lastname}`;
      const names = [nameOne, nameTwo].sort();
      const namePattern = `${names[0]} - ${names[1]}`;

      this.logger.log(
        `Searching for conversation with name pattern: "${namePattern}"`,
      );

      // Try to find by name
      const conversationByName = await this.conversationRepository
        .createQueryBuilder('conversation')
        .leftJoinAndSelect('conversation.participants', 'participants')
        .leftJoinAndSelect('conversation.messages', 'messages')
        .leftJoinAndSelect('messages.sender', 'sender')
        .where('conversation.name = :namePattern', { namePattern })
        .orderBy('conversation.updatedAt', 'DESC')
        .getOne();

      if (conversationByName) {
        this.logger.log(`Found conversation by name: ${conversationByName.id}`);

        // Ensure both users are participants
        const participantIds = conversationByName.participants.map((p) => p.id);
        if (!participantIds.includes(userOneId)) {
          this.logger.log(
            `Adding user ${userOneId} to conversation ${conversationByName.id}`,
          );
          await this.conversationRepository.query(
            `INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [conversationByName.id, userOneId],
          );
          conversationByName.participants.push(userOne);
        }

        if (!participantIds.includes(userTwoId)) {
          this.logger.log(
            `Adding user ${userTwoId} to conversation ${conversationByName.id}`,
          );
          await this.conversationRepository.query(
            `INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [conversationByName.id, userTwoId],
          );
          conversationByName.participants.push(userTwo);
        }

        return conversationByName;
      }

      this.logger.log('No existing conversation found between these users');
      return null;
    } catch (error) {
      this.logger.error(`Error finding private conversation: ${error.message}`);
      return null;
    }
  }

  /**
   * Find a conversation by its name and ensure the user is a participant
   */
  async findConversationByName(
    name: string,
    userId: string,
  ): Promise<Conversation | null> {
    try {
      this.logger.log(
        `Finding conversation by name: "${name}" for user ${userId}`,
      );

      // Find conversations with the exact name where the user is a participant
      const query = this.conversationRepository
        .createQueryBuilder('conversation')
        .leftJoinAndSelect('conversation.participants', 'participants')
        .leftJoinAndSelect('conversation.messages', 'messages')
        .leftJoinAndSelect('messages.sender', 'sender')
        .where('conversation.name = :name', { name })
        .andWhere('participants.id = :userId', { userId })
        .orderBy('conversation.updatedAt', 'DESC');

      const conversation = await query.getOne();

      if (conversation) {
        this.logger.log(`Found conversation by name: ${conversation.id}`);
      } else {
        this.logger.log(
          `No conversation found with name: "${name}" for user ${userId}`,
        );
      }

      return conversation;
    } catch (error) {
      this.logger.error(`Error finding conversation by name: ${error.message}`);
      return null;
    }
  }

  async getUserConversations(userId: string): Promise<Conversation[]> {
    // Get user's role first
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    try {
      // Get all conversations where the user is a participant
      const conversations = await this.conversationRepository
        .createQueryBuilder('conversation')
        .leftJoinAndSelect('conversation.participants', 'participants')
        .leftJoinAndSelect('conversation.messages', 'messages')
        .leftJoinAndSelect('messages.sender', 'sender')
        .where('participants.id = :userId', { userId })
        .orderBy('conversation.updatedAt', 'DESC')
        .getMany();

      // If we have conversations, return them
      if (conversations.length > 0) {
        return conversations;
      }

      // Fallback to role-specific conversations
      let roleSpecificConversations = [];
      if (user.role === 'Teacher') {
        roleSpecificConversations =
          await this.getTeacherStudentConversations(userId);
      } else if (user.role === 'Student') {
        roleSpecificConversations =
          await this.getStudentTeacherConversations(userId);
      }

      return roleSpecificConversations;
    } catch (error) {
      this.logger.error(`Error getting user conversations: ${error.message}`);
      return [];
    }
  }

  async getConversationById(
    conversationId: string,
    userId: string,
  ): Promise<Conversation> {
    try {
      this.logger.log(
        `Getting conversation ${conversationId} for user ${userId}`,
      );

      const conversation = await this.conversationRepository.findOne({
        where: { id: conversationId },
        relations: ['participants', 'messages', 'messages.sender'],
      });

      if (!conversation) {
        this.logger.warn(`Conversation ${conversationId} not found`);
        throw new NotFoundException('Conversation not found');
      }

      // Get user details
      const user = await this.userRepository.findOne({
        where: { id: userId },
      });

      if (!user) {
        this.logger.warn(`User ${userId} not found`);
        throw new NotFoundException('User not found');
      }

      const isParticipant = conversation.participants.some(
        (participant) => participant.id === userId,
      );

      const isCreator = conversation.createdBy === userId;
      const isTeacher = user.role === 'Teacher';
      const isStudent = user.role === 'Student';

      // If user is already a participant, just return the conversation
      if (isParticipant) {
        this.logger.log(
          `User ${userId} is a participant in conversation ${conversationId}`,
        );
        return conversation;
      }

      // If user is the creator but not a participant, add them
      if (isCreator && !isParticipant) {
        this.logger.log(
          `Adding creator ${userId} as participant to conversation ${conversationId}`,
        );
        await this.conversationRepository.query(
          `INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [conversationId, userId],
        );
        conversation.participants.push(user);
        return conversation;
      }

      // Check if this is a teacher-student conversation and user is a teacher or student
      if ((isTeacher || isStudent) && !conversation.isGroupChat) {
        // Check if any participant is a teacher (for student) or student (for teacher)
        const participantIds = conversation.participants.map((p) => p.id);

        if (participantIds.length > 0) {
          const participantUsers = await this.userRepository
            .createQueryBuilder('user')
            .where('user.id IN (:...ids)', { ids: participantIds })
            .getMany();

          const hasTeacherParticipant = participantUsers.some(
            (participant) => participant.role === 'Teacher',
          );

          const hasStudentParticipant = participantUsers.some(
            (participant) => participant.role === 'Student',
          );

          // If user is teacher and there's a student participant, or vice versa, add user
          if (
            (isTeacher && hasStudentParticipant) ||
            (isStudent && hasTeacherParticipant)
          ) {
            this.logger.log(
              `Adding ${isTeacher ? 'Teacher' : 'Student'} ${userId} to conversation ${conversationId}`,
            );
            await this.conversationRepository.query(
              `INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
              [conversationId, userId],
            );
            conversation.participants.push(user);
            return conversation;
          }
        }
      }

      // If we get here, user is not a participant and doesn't qualify to be added
      this.logger.warn(
        `User ${userId} is not a participant in conversation ${conversationId} and doesn't qualify to be added`,
      );
      throw new ForbiddenException(
        'You are not a participant in this conversation',
      );
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      this.logger.error(`Error getting conversation: ${error.message}`);
      throw new InternalServerErrorException('Failed to get conversation');
    }
  }

  async sendMessage(
    sendMessageDto: SendMessageDto,
    senderId: string,
  ): Promise<Message> {
    this.logger.debug(
      `Sending message: conversationId=${sendMessageDto.conversationId}, senderId=${senderId}`,
    );

    const conversation = await this.conversationRepository.findOne({
      where: { id: sendMessageDto.conversationId },
      relations: ['participants'],
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (!conversation.participants.some((p) => p.id === senderId)) {
      throw new ForbiddenException(
        'You are not a participant in this conversation',
      );
    }

    const sender = await this.userRepository.findOne({
      where: { id: senderId },
    });

    if (!sender) {
      throw new NotFoundException('Sender not found');
    }

    // Validate message content - either text content or file must be provided
    if (!sendMessageDto.content && !sendMessageDto.fileName) {
      throw new Error('Message must contain either text content or a file');
    }

    // Determine message type
    let messageType: 'text' | 'file' | 'image' = 'text';
    if (sendMessageDto.fileName) {
      if (sendMessageDto.mimeType?.startsWith('image/')) {
        messageType = 'image';
      } else {
        messageType = 'file';
      }
    }

    // Explicitly set all ID fields to ensure none are null
    const message = this.messageRepository.create({
      content: sendMessageDto.content || '',
      fileName: sendMessageDto.fileName,
      filePath: sendMessageDto.filePath,
      fileSize: sendMessageDto.fileSize,
      mimeType: sendMessageDto.mimeType,
      messageType: messageType,
      sender,
      senderId: senderId, // Set sender_id column
      senderIdCamelCase: senderId, // Set senderId column (camelCase)
      conversation,
      conversationId: conversation.id, // Set conversation_id column
      conversationIdCamelCase: conversation.id, // Set conversationId column (camelCase)
    });

    // Log the message object before saving to verify all IDs are set
    this.logger.debug(
      `Creating message with senderId: ${senderId}, conversationId: ${conversation.id}`,
    );
    this.logger.debug(`Message object before save: ${JSON.stringify(message)}`);

    try {
      const savedMessage = await this.messageRepository.save(message);
      this.logger.debug(
        `Message saved successfully with ID: ${savedMessage.id}`,
      );

      // Update conversation's updatedAt timestamp
      await this.conversationRepository.update(
        { id: conversation.id },
        { updatedAt: new Date() },
      );

      // Fetch the complete message with sender information
      const completeMessage = await this.messageRepository.findOne({
        where: { id: savedMessage.id },
        relations: ['sender'],
      });

      if (!completeMessage) {
        throw new Error(
          `Failed to retrieve saved message with ID: ${savedMessage.id}`,
        );
      }

      return completeMessage;
    } catch (error) {
      this.logger.error(`Error saving message: ${error.message}`);
      this.logger.error(error.stack);
      throw error;
    }
  }

  async markMessagesAsRead(
    conversationId: string,
    userId: string,
  ): Promise<void> {
    try {
      const conversation = await this.conversationRepository.findOne({
        where: { id: conversationId },
        relations: ['participants'],
      });

      if (!conversation) {
        throw new NotFoundException('Conversation not found');
      }

      if (!conversation.participants.some((p) => p.id === userId)) {
        throw new ForbiddenException(
          'You are not a participant in this conversation',
        );
      }

      const result = await this.messageRepository
        .createQueryBuilder()
        .update(Message)
        .set({ isRead: true })
        .where('conversation_id = :conversationId', { conversationId })
        .andWhere('sender_id != :userId', { userId })
        .andWhere('isRead = :isRead', { isRead: false })
        .execute();

      if (result.affected > 0) {
        this.logger.debug(
          `Marked ${result.affected} messages as read in conversation ${conversationId}`,
        );
      }
    } catch (error) {
      this.logger.error(`Error in markMessagesAsRead: ${error.message}`);
      throw error;
    }
  }

  async createTeacherStudentChat(
    teacherId: string,
    studentId: string,
    initialMessage: string,
  ): Promise<Conversation> {
    this.logger.debug(
      `Creating teacher-student chat: teacherId=${teacherId}, studentId=${studentId}`,
    );

    const teacher = await this.userRepository.findOne({
      where: { id: teacherId },
    });

    if (!teacher) {
      throw new NotFoundException('Teacher not found');
    }

    if (teacher.role !== 'Teacher') {
      throw new ForbiddenException('Only teachers can initiate this chat');
    }

    const student = await this.userRepository.findOne({
      where: { id: studentId },
    });

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    if (student.role !== 'Student') {
      throw new ForbiddenException(
        'Can only chat with users who have the Student role',
      );
    }

    // First check if a conversation already exists
    const existingConversation = await this.findPrivateConversation(
      teacherId,
      studentId,
    );

    if (existingConversation) {
      this.logger.debug(
        `Found existing conversation: ${existingConversation.id}`,
      );

      // If there's an existing conversation, send the initial message if provided
      if (initialMessage) {
        this.logger.debug(
          `Sending initial message to existing conversation: ${existingConversation.id}`,
        );

        try {
          await this.sendMessage(
            {
              content: initialMessage,
              conversationId: existingConversation.id,
            },
            teacherId, // Explicitly pass teacherId as senderId
          );
        } catch (error) {
          this.logger.error(`Error sending initial message: ${error.message}`);
          // Continue even if message sending fails
        }
      }
      return this.getConversationById(existingConversation.id, teacherId);
    }

    // Create a new conversation
    this.logger.debug(
      `Creating new conversation between teacher ${teacherId} and student ${studentId}`,
    );

    const conversation = await this.createConversation({
      participantIds: [studentId, teacherId], // Ensure both participants are included
      name: `${teacher.firstname} ${teacher.lastname} - ${student.firstname} ${student.lastname}`,
      isGroupChat: false,
      createdBy: teacherId,
    });

    this.logger.debug(`New conversation created: ${conversation.id}`);

    // Send the initial message
    if (initialMessage) {
      this.logger.debug(
        `Sending initial message to new conversation: ${conversation.id}`,
      );

      try {
        await this.sendMessage(
          {
            content: initialMessage,
            conversationId: conversation.id,
          },
          teacherId, // Explicitly pass teacherId as senderId
        );
      } catch (error) {
        this.logger.error(
          `Error sending initial message to new conversation: ${error.message}`,
        );
        // Continue even if message sending fails
      }
    }

    return this.getConversationById(conversation.id, teacherId);
  }

  async getTeacherStudentConversations(
    teacherId: string,
  ): Promise<Conversation[]> {
    try {
      // Get all conversations where the teacher is a participant
      const teacherConversations = await this.conversationRepository
        .createQueryBuilder('conversation')
        .leftJoinAndSelect('conversation.participants', 'participants')
        .leftJoinAndSelect('conversation.messages', 'messages')
        .leftJoinAndSelect('messages.sender', 'sender')
        .where('conversation.isGroupChat = :isGroupChat', {
          isGroupChat: false,
        })
        .andWhere('participants.id = :teacherId', { teacherId })
        .orderBy('conversation.updatedAt', 'DESC')
        .getMany();

      // Filter to ensure at least one student is in each conversation
      const filteredConversations = teacherConversations.filter((conv) => {
        return conv.participants.some(
          (p) => p.id !== teacherId && p.role === 'Student',
        );
      });

      return filteredConversations;
    } catch (error) {
      this.logger.error('Error getting teacher-student conversations:', error);
      return [];
    }
  }

  async getStudentTeacherConversations(
    studentId: string,
  ): Promise<Conversation[]> {
    try {
      // Get all conversations where the student is a participant
      const studentConversations = await this.conversationRepository
        .createQueryBuilder('conversation')
        .leftJoinAndSelect('conversation.participants', 'participants')
        .leftJoinAndSelect('conversation.messages', 'messages')
        .leftJoinAndSelect('messages.sender', 'sender')
        .where('conversation.isGroupChat = :isGroupChat', {
          isGroupChat: false,
        })
        .andWhere('participants.id = :studentId', { studentId })
        .orderBy('conversation.updatedAt', 'DESC')
        .getMany();

      // Filter to ensure at least one teacher is in each conversation
      const filteredConversations = studentConversations.filter((conv) => {
        return conv.participants.some(
          (p) => p.id !== studentId && p.role === 'Teacher',
        );
      });

      return filteredConversations;
    } catch (error) {
      this.logger.error('Error getting student-teacher conversations:', error);
      return [];
    }
  }

  async createPrivateConversation(
    userOneId: string,
    userTwoId: string,
  ): Promise<Conversation> {
    try {
      this.logger.log(
        `Creating private conversation between users ${userOneId} and ${userTwoId}`,
      );

      // Check if a conversation already exists between these users
      const existingConversation = await this.findPrivateConversation(
        userOneId,
        userTwoId,
      );

      if (existingConversation) {
        this.logger.log(
          `Found existing conversation ${existingConversation.id}, returning it instead of creating a new one`,
        );
        return existingConversation;
      }

      // Get user details for naming the conversation
      const userOne = await this.userRepository.findOne({
        where: { id: userOneId },
      });
      const userTwo = await this.userRepository.findOne({
        where: { id: userTwoId },
      });

      if (!userOne || !userTwo) {
        throw new NotFoundException('One or both users not found');
      }

      // Create name by sorting alphabetically for consistency
      const nameOne = `${userOne.firstname} ${userOne.lastname}`;
      const nameTwo = `${userTwo.firstname} ${userTwo.lastname}`;
      const names = [nameOne, nameTwo].sort();
      const conversationName = `${names[0]} - ${names[1]}`;

      // Create the conversation
      const conversation = this.conversationRepository.create({
        name: conversationName,
        isGroupChat: false,
        createdBy: userOneId,
        participants: [userOne, userTwo],
      });

      const savedConversation =
        await this.conversationRepository.save(conversation);
      this.logger.log(
        `Created new private conversation: ${savedConversation.id}`,
      );

      // Ensure the conversation has both participants in the join table
      await this.conversationRepository.query(
        `INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2), ($1, $3) ON CONFLICT DO NOTHING`,
        [savedConversation.id, userOneId, userTwoId],
      );

      // Reload the conversation with participants to ensure they're properly attached
      const fullConversation = await this.conversationRepository.findOne({
        where: { id: savedConversation.id },
        relations: ['participants', 'messages', 'messages.sender'],
      });

      if (!fullConversation) {
        throw new InternalServerErrorException(
          'Failed to load created conversation',
        );
      }

      return fullConversation;
    } catch (error) {
      this.logger.error(
        `Error creating private conversation: ${error.message}`,
      );
      throw error;
    }
  }

  // Get available users for a teacher to chat with
  async getAvailableUsersForTeacher(teacherId: string): Promise<any[]> {
    try {
      this.logger.log(`Getting available users for teacher ${teacherId}`);

      // Get all students and other teachers
      const users = await this.userRepository
        .createQueryBuilder('user')
        .where('user.id != :teacherId', { teacherId })
        .andWhere('(user.role = :studentRole OR user.role = :teacherRole)')
        .setParameter('studentRole', 'Student')
        .setParameter('teacherRole', 'Teacher')
        .orderBy('user.role', 'ASC')
        .addOrderBy('user.firstname', 'ASC')
        .addOrderBy('user.lastname', 'ASC')
        .getMany();

      return users.map((user) => ({
        id: user.id,
        firstname: user.firstname,
        lastname: user.lastname,
        role: user.role,
        avatar: user.avatar || null,
        email: user.email,
      }));
    } catch (error) {
      this.logger.error(
        `Error getting available users for teacher: ${error.message}`,
      );
      return [];
    }
  }

  // Get available users for a student to chat with
  async getAvailableUsersForStudent(studentId: string): Promise<any[]> {
    try {
      this.logger.log(`Getting available users for student ${studentId}`);

      // For simplicity, just return all teachers for students
      // This avoids issues with class relationships and ensures students can always chat with teachers
      const teachers = await this.userRepository
        .createQueryBuilder('user')
        .where('user.role = :teacherRole')
        .setParameter('teacherRole', 'Teacher')
        .orderBy('user.firstname', 'ASC')
        .addOrderBy('user.lastname', 'ASC')
        .getMany();

      this.logger.log(
        `Found ${teachers.length} teachers for student ${studentId}`,
      );

      return teachers.map((teacher) => ({
        id: teacher.id,
        firstname: teacher.firstname,
        lastname: teacher.lastname,
        role: teacher.role,
        avatar: teacher.avatar || null,
        email: teacher.email,
      }));
    } catch (error) {
      this.logger.error(
        `Error getting available users for student: ${error.message}`,
      );
      return [];
    }
  }

  // Get available users for a parent to chat with
  async getAvailableUsersForParent(parentId: string): Promise<any[]> {
    try {
      this.logger.log(`Getting available users for parent ${parentId}`);

      // For simplicity and reliability, just return all teachers for parents
      // This ensures parents can always chat with teachers even if the parent-child
      // or class relationships aren't properly set up in the database
      const allTeachers = await this.userRepository
        .createQueryBuilder('user')
        .where('user.role = :teacherRole')
        .setParameter('teacherRole', 'Teacher')
        .orderBy('user.firstname', 'ASC')
        .addOrderBy('user.lastname', 'ASC')
        .getMany();

      if (allTeachers.length === 0) {
        this.logger.log('No teachers found in the system');
        return [];
      }

      this.logger.log(
        `Found ${allTeachers.length} teachers for parent ${parentId}`,
      );
      return allTeachers.map((teacher) => ({
        id: teacher.id,
        firstname: teacher.firstname,
        lastname: teacher.lastname,
        role: teacher.role,
        avatar: teacher.avatar || null,
        email: teacher.email,
      }));
    } catch (error) {
      this.logger.error(
        `Error getting available users for parent: ${error.message}`,
      );
      return [];
    }
  }

  // Get available users for an admin to chat with
  async getAvailableUsersForAdmin(adminId: string): Promise<any[]> {
    try {
      this.logger.log(`Getting available users for admin ${adminId}`);

      // Admins can chat with everyone except themselves
      const users = await this.userRepository
        .createQueryBuilder('user')
        .where('user.id != :adminId', { adminId })
        .orderBy('user.role', 'ASC')
        .addOrderBy('user.firstname', 'ASC')
        .addOrderBy('user.lastname', 'ASC')
        .getMany();

      return users.map((user) => ({
        id: user.id,
        firstname: user.firstname,
        lastname: user.lastname,
        role: user.role,
        avatar: user.avatar || null,
        email: user.email,
      }));
    } catch (error) {
      this.logger.error(
        `Error getting available users for admin: ${error.message}`,
      );
      return [];
    }
  }

  /**
   * Get unread messages count for each conversation
   * @param userId The user ID to check unread messages for
   * @returns Array of conversation IDs with unread message counts
   */
  async getUnreadMessages(
    userId: string,
  ): Promise<{ conversationId: string; count: number }[]> {
    try {
      this.logger.log(`Getting unread messages for user ${userId}`);

      // Get all conversations where the user is a participant
      const conversations = await this.conversationRepository
        .createQueryBuilder('conversation')
        .leftJoinAndSelect('conversation.participants', 'participants')
        .where('participants.id = :userId', { userId })
        .getMany();

      if (!conversations || conversations.length === 0) {
        this.logger.log(`No conversations found for user ${userId}`);
        return [];
      }

      const conversationIds = conversations.map((conv) => conv.id);

      // Get unread message counts for each conversation
      const unreadCounts = await this.messageRepository
        .createQueryBuilder('message')
        .select('message.conversation_id', 'conversationId')
        .addSelect('COUNT(message.id)', 'count')
        .where('message.conversation_id IN (:...conversationIds)', {
          conversationIds,
        })
        .andWhere('message.sender_id != :userId', { userId })
        .andWhere('message.isRead = :isRead', { isRead: false })
        .groupBy('message.conversation_id')
        .getRawMany();

      return unreadCounts.map((item) => ({
        conversationId: item.conversationId,
        count: parseInt(item.count, 10),
      }));
    } catch (error) {
      this.logger.error(`Error getting unread messages: ${error.message}`);
      throw error;
    }
  }
}
