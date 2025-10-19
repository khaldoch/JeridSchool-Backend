import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  FlashcardDeck,
  DeckVisibility,
} from './entities/flashcard-deck.entity';
import { FlashcardCard } from './entities/flashcard-card.entity';
import { CreateFlashcardDeckDto } from './dto/create-flashcard-deck.dto';
import { UpdateFlashcardDeckDto } from './dto/update-flashcard-deck.dto';
import { CreateFlashcardCardDto } from './dto/create-flashcard-card.dto';
import { UpdateFlashcardCardDto } from './dto/update-flashcard-card.dto';
import { ReorderCardsDto } from './dto/reorder-cards.dto';
import { GenerateAiFlashcardsDto } from './dto/generate-ai-flashcards.dto';
import { AIService } from '../ai/ai.service';
import { Role } from '../../auth/enums/role.enum';

@Injectable()
export class FlashcardsService {
  private readonly logger = new Logger(FlashcardsService.name);

  constructor(
    @InjectRepository(FlashcardDeck)
    private deckRepository: Repository<FlashcardDeck>,
    @InjectRepository(FlashcardCard)
    private cardRepository: Repository<FlashcardCard>,
    private aiService: AIService,
  ) {}

  // Deck methods
  async createDeck(
    userId: string,
    userRole: Role,
    createDeckDto: CreateFlashcardDeckDto,
  ): Promise<FlashcardDeck> {
    // Check if user has reached the deck limit (3 decks)
    const userDecks = await this.deckRepository.count({
      where: { ownerId: userId },
    });

    if (userDecks >= 3) {
      throw new BadRequestException('You cannot create more than 3 decks');
    }

    const deck = this.deckRepository.create({
      ...createDeckDto,
      ownerId: userId,
      cardCount: 0,
    });

    return this.deckRepository.save(deck);
  }

  async findAllDecks(userId: string, userRole: Role): Promise<FlashcardDeck[]> {
    // For teachers and students, return their own decks
    if (userRole === Role.TEACHER || userRole === Role.STUDENT) {
      return this.deckRepository.find({
        where: { ownerId: userId },
        order: { updatedAt: 'DESC' },
      });
    }

    // For admins, return all decks
    if (userRole === Role.ADMIN || userRole === Role.SUPER_ADMIN) {
      return this.deckRepository.find({
        order: { updatedAt: 'DESC' },
      });
    }

    return [];
  }

  async findPublicDecks(): Promise<FlashcardDeck[]> {
    return this.deckRepository.find({
      where: { visibility: DeckVisibility.PUBLIC },
      order: { updatedAt: 'DESC' },
    });
  }

  async findDeckById(
    id: string,
    userId: string,
    userRole: Role,
  ): Promise<FlashcardDeck> {
    const deck = await this.deckRepository.findOne({
      where: { id },
      relations: ['cards'],
    });

    if (!deck) {
      throw new NotFoundException(`Deck with ID "${id}" not found`);
    }

    // Check if user has access to this deck
    if (
      deck.visibility === DeckVisibility.PRIVATE &&
      deck.ownerId !== userId &&
      userRole !== Role.ADMIN &&
      userRole !== Role.SUPER_ADMIN
    ) {
      throw new ForbiddenException('You do not have access to this deck');
    }

    // Sort cards by order
    if (deck.cards) {
      deck.cards.sort((a, b) => a.order - b.order);
    }

    return deck;
  }

  async updateDeck(
    id: string,
    userId: string,
    userRole: Role,
    updateDeckDto: UpdateFlashcardDeckDto,
  ): Promise<FlashcardDeck> {
    const deck = await this.findDeckById(id, userId, userRole);

    // Check if user has permission to update this deck
    if (
      deck.ownerId !== userId &&
      userRole !== Role.ADMIN &&
      userRole !== Role.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'You do not have permission to update this deck',
      );
    }

    Object.assign(deck, updateDeckDto);
    return this.deckRepository.save(deck);
  }

  async removeDeck(id: string, userId: string, userRole: Role): Promise<void> {
    const deck = await this.findDeckById(id, userId, userRole);

    // Check if user has permission to delete this deck
    if (
      deck.ownerId !== userId &&
      userRole !== Role.ADMIN &&
      userRole !== Role.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'You do not have permission to delete this deck',
      );
    }

    await this.deckRepository.remove(deck);
  }

  // Card methods
  async createCard(
    userId: string,
    userRole: Role,
    createCardDto: CreateFlashcardCardDto,
  ): Promise<FlashcardCard> {
    const deck = await this.findDeckById(
      createCardDto.deckId,
      userId,
      userRole,
    );

    // Check if user has permission to add cards to this deck
    if (
      deck.ownerId !== userId &&
      userRole !== Role.ADMIN &&
      userRole !== Role.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'You do not have permission to add cards to this deck',
      );
    }

    // Check if deck has reached the card limit (50 cards)
    if (deck.cardCount >= 50) {
      throw new BadRequestException('A deck cannot contain more than 50 cards');
    }

    // Set the order to be the last position if not specified
    if (createCardDto.order === undefined) {
      createCardDto.order = deck.cardCount;
    }

    // Create a new card instance directly without using repository.create
    const card = new FlashcardCard();
    card.frontText = createCardDto.frontText;
    card.backText = createCardDto.backText;
    card.frontImage = createCardDto.frontImage;
    card.backImage = createCardDto.backImage;
    card.order =
      createCardDto.order !== undefined ? createCardDto.order : deck.cardCount;
    card.deckId = createCardDto.deckId; // Explicitly set deckId

    // Debug log
    console.log('Creating card with deckId:', card.deckId);
    console.log('Full card object:', JSON.stringify(card, null, 2));

    try {
      // Use a simpler approach without transactions
      // First, insert the card directly using a raw query
      const insertResult = await this.cardRepository.query(
        `INSERT INTO "flashcard_card" ("frontText", "backText", "frontImage", "backImage", "order", "deckId")
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          card.frontText,
          card.backText,
          card.frontImage,
          card.backImage,
          card.order,
          card.deckId,
        ],
      );

      const savedCard = insertResult[0];
      console.log('Card inserted successfully using raw query:', savedCard);

      // Update the card count in the deck separately
      await this.deckRepository.increment({ id: deck.id }, 'cardCount', 1);
      console.log(`Incremented card count for deck ${deck.id}`);

      return savedCard;
    } catch (error) {
      console.error('Error saving card:', error);
      throw new BadRequestException(`Failed to create card: ${error.message}`);
    }
  }

  async updateCard(
    id: string,
    userId: string,
    userRole: Role,
    updateCardDto: UpdateFlashcardCardDto,
  ): Promise<FlashcardCard> {
    const card = await this.cardRepository.findOne({
      where: { id },
      relations: ['deck'],
    });

    if (!card) {
      throw new NotFoundException(`Card with ID "${id}" not found`);
    }

    // Check if user has permission to update this card
    if (
      card.deck.ownerId !== userId &&
      userRole !== Role.ADMIN &&
      userRole !== Role.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'You do not have permission to update this card',
      );
    }

    // If changing the deck, check if the user has permission to move the card
    if (updateCardDto.deckId && updateCardDto.deckId !== card.deckId) {
      const targetDeck = await this.findDeckById(
        updateCardDto.deckId,
        userId,
        userRole,
      );

      // Check if user has permission to add cards to the target deck
      if (
        targetDeck.ownerId !== userId &&
        userRole !== Role.ADMIN &&
        userRole !== Role.SUPER_ADMIN
      ) {
        throw new ForbiddenException(
          'You do not have permission to move cards to this deck',
        );
      }

      // Check if target deck has reached the card limit
      if (targetDeck.cardCount >= 50) {
        throw new BadRequestException(
          'The target deck cannot contain more than 50 cards',
        );
      }

      // Update card counts in both decks
      card.deck.cardCount -= 1;
      targetDeck.cardCount += 1;

      await this.deckRepository.save(card.deck);
      await this.deckRepository.save(targetDeck);
    }

    // Debug log
    console.log('Updating card with ID:', id);
    console.log('Original card:', JSON.stringify(card, null, 2));
    console.log('Update DTO:', JSON.stringify(updateCardDto, null, 2));

    try {
      // Prepare update values
      const updateValues: any = {};

      // Only include fields that are provided in the DTO
      if (updateCardDto.frontText !== undefined)
        updateValues.frontText = updateCardDto.frontText;
      if (updateCardDto.backText !== undefined)
        updateValues.backText = updateCardDto.backText;
      if (updateCardDto.frontImage !== undefined)
        updateValues.frontImage = updateCardDto.frontImage;
      if (updateCardDto.backImage !== undefined)
        updateValues.backImage = updateCardDto.backImage;
      if (updateCardDto.order !== undefined)
        updateValues.order = updateCardDto.order;

      // Check if we're changing the deck
      const changingDeck =
        updateCardDto.deckId && updateCardDto.deckId !== card.deckId;

      // If changing deck, verify the target deck exists and user has permissions
      let targetDeck = null;
      if (changingDeck) {
        targetDeck = await this.findDeckById(
          updateCardDto.deckId,
          userId,
          userRole,
        );

        // Check if target deck has reached the card limit
        if (targetDeck.cardCount >= 50) {
          throw new BadRequestException(
            'The target deck cannot contain more than 50 cards',
          );
        }

        // Set the deckId in the update values
        updateValues.deckId = updateCardDto.deckId;
      }

      console.log('Update values:', updateValues);

      // Update the card using a direct query
      const updateResult = await this.cardRepository.query(
        `UPDATE "flashcard_card" SET ${Object.keys(updateValues)
          .map((key, i) => `"${key}" = $${i + 1}`)
          .join(', ')}, "updatedAt" = CURRENT_TIMESTAMP
         WHERE "id" = $${Object.keys(updateValues).length + 1}
         RETURNING *`,
        [...Object.values(updateValues), id],
      );

      const updatedCard = updateResult[0];
      console.log('Card updated successfully using raw query:', updatedCard);

      // If the deck was changed, update the card counts
      if (changingDeck && targetDeck) {
        // Decrement count in original deck
        await this.deckRepository.decrement(
          { id: card.deckId },
          'cardCount',
          1,
        );
        console.log(`Decremented card count for original deck ${card.deckId}`);

        // Increment count in target deck
        await this.deckRepository.increment(
          { id: targetDeck.id },
          'cardCount',
          1,
        );
        console.log(`Incremented card count for target deck ${targetDeck.id}`);
      }

      return updatedCard;
    } catch (error) {
      console.error('Error updating card:', error);
      throw new BadRequestException(`Failed to update card: ${error.message}`);
    }
  }

  async removeCard(id: string, userId: string, userRole: Role): Promise<void> {
    const card = await this.cardRepository.findOne({
      where: { id },
      relations: ['deck'],
    });

    if (!card) {
      throw new NotFoundException(`Card with ID "${id}" not found`);
    }

    // Check if user has permission to delete this card
    if (
      card.deck.ownerId !== userId &&
      userRole !== Role.ADMIN &&
      userRole !== Role.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'You do not have permission to delete this card',
      );
    }

    try {
      // First, decrement the card count in the deck
      await this.deckRepository.decrement({ id: card.deck.id }, 'cardCount', 1);
      console.log(`Decremented card count for deck ${card.deck.id}`);

      // Then, delete the card using a direct query
      await this.cardRepository.query(
        `DELETE FROM "flashcard_card" WHERE "id" = $1`,
        [id],
      );
      console.log(`Card ${id} deleted successfully`);
    } catch (error) {
      console.error('Error removing card:', error);
      throw new BadRequestException(`Failed to remove card: ${error.message}`);
    }
  }

  async reorderCards(
    deckId: string,
    userId: string,
    userRole: Role,
    reorderDto: ReorderCardsDto,
  ): Promise<FlashcardCard[]> {
    const deck = await this.findDeckById(deckId, userId, userRole);

    // Check if user has permission to reorder cards in this deck
    if (
      deck.ownerId !== userId &&
      userRole !== Role.ADMIN &&
      userRole !== Role.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'You do not have permission to reorder cards in this deck',
      );
    }

    // Debug log
    console.log('Reordering cards for deck:', deckId);
    console.log('Reorder DTO:', JSON.stringify(reorderDto, null, 2));

    try {
      // Update the order of each card using direct queries
      for (const item of reorderDto.cards) {
        console.log(`Updating card ${item.id} to order ${item.order}`);

        // Update the order directly using a raw query
        await this.cardRepository.query(
          `UPDATE "flashcard_card" SET "order" = $1, "updatedAt" = CURRENT_TIMESTAMP
           WHERE "id" = $2 AND "deckId" = $3`,
          [item.order, item.id, deckId],
        );
      }

      // Return the updated cards
      const updatedCards = await this.cardRepository.query(
        `SELECT * FROM "flashcard_card" WHERE "deckId" = $1 ORDER BY "order" ASC`,
        [deckId],
      );

      return updatedCards;
    } catch (error) {
      console.error('Error reordering cards:', error);
      throw new BadRequestException(
        `Failed to reorder cards: ${error.message}`,
      );
    }
  }

  // Study session methods have been removed

  /**
   * Get all cards for a specific deck
   * @param deckId Deck ID
   * @param userId User ID
   * @param userRole User role
   * @returns Array of flashcard cards
   */
  async findCardsByDeckId(
    deckId: string,
    userId: string,
    userRole: Role,
  ): Promise<FlashcardCard[]> {
    // First check if the user has access to the deck
    const deck = await this.findDeckById(deckId, userId, userRole);

    // If the deck has cards loaded, return them
    if (deck.cards) {
      return deck.cards;
    }

    // Otherwise, fetch cards directly
    const cards = await this.cardRepository.find({
      where: { deckId },
      order: { order: 'ASC' },
    });

    return cards;
  }

  /**
   * Generate flashcards using AI
   * @param userId User ID
   * @param userRole User role
   * @param generateDto DTO with topic, number of cards, and optional deck ID
   * @returns Generated flashcards
   */
  async generateAIFlashcards(
    userId: string,
    userRole: Role,
    generateDto: GenerateAiFlashcardsDto,
  ): Promise<{
    cards: { frontText: string; backText: string }[];
    deckId?: string;
  }> {
    this.logger.log(`Generating AI flashcards for topic: ${generateDto.topic}`);

    // Check if deckId is provided and user has access to it
    let deck: FlashcardDeck | null = null;

    if (generateDto.deckId) {
      try {
        deck = await this.findDeckById(generateDto.deckId, userId, userRole);

        // Check if user has permission to add cards to this deck
        if (
          deck.ownerId !== userId &&
          userRole !== Role.ADMIN &&
          userRole !== Role.SUPER_ADMIN
        ) {
          throw new ForbiddenException(
            'You do not have permission to add cards to this deck',
          );
        }

        // Check if adding these cards would exceed the deck limit
        const remainingCapacity = 50 - deck.cardCount;
        if (remainingCapacity < generateDto.numCards) {
          throw new BadRequestException(
            `Cannot add ${generateDto.numCards} cards to this deck. Only ${remainingCapacity} slots available.`,
          );
        }
      } catch (error) {
        if (
          error instanceof ForbiddenException ||
          error instanceof BadRequestException
        ) {
          throw error;
        }
        // If deck not found, just continue without a deck
        this.logger.warn(
          `Deck with ID ${generateDto.deckId} not found, continuing without deck`,
        );
      }
    }

    try {
      // Generate flashcards using AI service
      const generatedCards = await this.aiService.generateFlashcards(
        generateDto.topic,
        generateDto.numCards,
      );

      // If a deck was specified and valid, add the cards to it
      if (deck && generateDto.deckId) {
        this.logger.log(
          `Adding ${generatedCards.length} generated cards to deck ${deck.id}`,
        );

        // Add each card to the deck
        for (const [index, cardData] of generatedCards.entries()) {
          const createCardDto = new CreateFlashcardCardDto();
          createCardDto.frontText = cardData.frontText;
          createCardDto.backText = cardData.backText;
          createCardDto.deckId = deck.id;
          createCardDto.order = deck.cardCount + index;

          await this.createCard(userId, userRole, createCardDto);
        }

        return {
          cards: generatedCards,
          deckId: deck.id,
        };
      }

      // If no deck specified or deck not found, just return the generated cards
      return {
        cards: generatedCards,
      };
    } catch (error) {
      this.logger.error(`Error generating AI flashcards: ${error.message}`);
      throw new BadRequestException(
        `Failed to generate flashcards: ${error.message}`,
      );
    }
  }
}
