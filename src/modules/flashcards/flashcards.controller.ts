import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { FlashcardsService } from './flashcards.service';
import { CreateFlashcardDeckDto } from './dto/create-flashcard-deck.dto';
import { UpdateFlashcardDeckDto } from './dto/update-flashcard-deck.dto';
import { CreateFlashcardCardDto } from './dto/create-flashcard-card.dto';
import { UpdateFlashcardCardDto } from './dto/update-flashcard-card.dto';
import { GenerateAiFlashcardsDto } from './dto/generate-ai-flashcards.dto';
import { ReorderCardsDto } from './dto/reorder-cards.dto';
import { FlashcardDeck } from './entities/flashcard-deck.entity';
import { FlashcardCard } from './entities/flashcard-card.entity';

import { Roles } from '../../auth/decorators/roles.decorator';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { AuthGuard } from '@nestjs/passport';
import { Role } from '../../auth/enums/role.enum';
import { RequestWithUser } from '../../auth/middleware/user-info.middleware';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@ApiTags('Flashcards')
@Controller('flashcards')
export class FlashcardsController {
  constructor(private readonly flashcardsService: FlashcardsService) {}

  // Deck endpoints
  @Post('decks')
  @Roles(Role.TEACHER, Role.STUDENT, Role.B2C_CLIENT)
  @ApiOperation({ summary: 'Create a new flashcard deck' })
  @ApiBody({ type: CreateFlashcardDeckDto })
  @ApiResponse({
    status: 201,
    description: 'Deck successfully created',
    type: FlashcardDeck,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createDeck(
    @Body() createDeckDto: CreateFlashcardDeckDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.flashcardsService.createDeck(
      req.user.id,
      req.user.role,
      createDeckDto,
    );
  }

  @Get('decks')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Get all flashcard decks for the current user' })
  @ApiResponse({
    status: 200,
    description: 'Return all decks for the current user',
    type: [FlashcardDeck],
  })
  async findAllDecks(@Request() req: RequestWithUser) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.flashcardsService.findAllDecks(req.user.id, req.user.role);
  }

  @Get('public-decks')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Get all public flashcard decks' })
  @ApiResponse({
    status: 200,
    description: 'Return all public decks',
    type: [FlashcardDeck],
  })
  async findPublicDecks() {
    return this.flashcardsService.findPublicDecks();
  }

  @Get('decks/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Get a flashcard deck by id' })
  @ApiParam({
    name: 'id',
    description: 'Deck ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Return the deck',
    type: FlashcardDeck,
  })
  @ApiResponse({ status: 404, description: 'Deck not found' })
  async findDeckById(@Param('id') id: string, @Request() req: RequestWithUser) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.flashcardsService.findDeckById(id, req.user.id, req.user.role);
  }

  @Patch('decks/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Update a flashcard deck' })
  @ApiParam({
    name: 'id',
    description: 'Deck ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateFlashcardDeckDto })
  @ApiResponse({
    status: 200,
    description: 'Deck successfully updated',
    type: FlashcardDeck,
  })
  @ApiResponse({ status: 404, description: 'Deck not found' })
  async updateDeck(
    @Param('id') id: string,
    @Body() updateDeckDto: UpdateFlashcardDeckDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.flashcardsService.updateDeck(
      id,
      req.user.id,
      req.user.role,
      updateDeckDto,
    );
  }

  @Delete('decks/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Delete a flashcard deck' })
  @ApiParam({
    name: 'id',
    description: 'Deck ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, description: 'Deck successfully deleted' })
  @ApiResponse({ status: 404, description: 'Deck not found' })
  async removeDeck(@Param('id') id: string, @Request() req: RequestWithUser) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    await this.flashcardsService.removeDeck(id, req.user.id, req.user.role);
    return { message: 'Deck successfully deleted' };
  }

  // Card endpoints
  @Post('cards')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Create a new flashcard' })
  @ApiBody({ type: CreateFlashcardCardDto })
  @ApiResponse({
    status: 201,
    description: 'Card successfully created',
    type: FlashcardCard,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createCard(
    @Body() createCardDto: CreateFlashcardCardDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.flashcardsService.createCard(
      req.user.id,
      req.user.role,
      createCardDto,
    );
  }

  @Patch('cards/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Update a flashcard' })
  @ApiParam({
    name: 'id',
    description: 'Card ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateFlashcardCardDto })
  @ApiResponse({
    status: 200,
    description: 'Card successfully updated',
    type: FlashcardCard,
  })
  @ApiResponse({ status: 404, description: 'Card not found' })
  async updateCard(
    @Param('id') id: string,
    @Body() updateCardDto: UpdateFlashcardCardDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.flashcardsService.updateCard(
      id,
      req.user.id,
      req.user.role,
      updateCardDto,
    );
  }

  @Delete('cards/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Delete a flashcard' })
  @ApiParam({
    name: 'id',
    description: 'Card ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, description: 'Card successfully deleted' })
  @ApiResponse({ status: 404, description: 'Card not found' })
  async removeCard(@Param('id') id: string, @Request() req: RequestWithUser) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    await this.flashcardsService.removeCard(id, req.user.id, req.user.role);
    return { message: 'Card successfully deleted' };
  }

  @Patch('decks/:id/reorder')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Reorder cards in a deck' })
  @ApiParam({
    name: 'id',
    description: 'Deck ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiBody({ type: ReorderCardsDto })
  @ApiResponse({
    status: 200,
    description: 'Cards successfully reordered',
    type: [FlashcardCard],
  })
  @ApiResponse({ status: 404, description: 'Deck not found' })
  async reorderCards(
    @Param('id') id: string,
    @Body() reorderDto: ReorderCardsDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.flashcardsService.reorderCards(
      id,
      req.user.id,
      req.user.role,
      reorderDto,
    );
  }

  @Get('decks/:id/cards')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Get all cards for a specific deck' })
  @ApiParam({
    name: 'id',
    description: 'Deck ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Return all cards for the specified deck',
    type: [FlashcardCard],
  })
  @ApiResponse({ status: 404, description: 'Deck not found' })
  async findCardsByDeckId(
    @Param('id') id: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.flashcardsService.findCardsByDeckId(
      id,
      req.user.id,
      req.user.role,
    );
  }

  // Study session endpoints have been removed

  // AI flashcard generation endpoint
  @Post('ai/generate')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Generate flashcards using AI' })
  @ApiBody({ type: GenerateAiFlashcardsDto })
  @ApiResponse({
    status: 201,
    description: 'Flashcards successfully generated',
    schema: {
      type: 'object',
      properties: {
        cards: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              frontText: { type: 'string' },
              backText: { type: 'string' },
            },
          },
        },
        deckId: { type: 'string', nullable: true },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async generateAIFlashcards(
    @Body() generateDto: GenerateAiFlashcardsDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.flashcardsService.generateAIFlashcards(
      req.user.id,
      req.user.role,
      generateDto,
    );
  }
}
