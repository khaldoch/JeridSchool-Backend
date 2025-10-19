import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FlashcardsService } from './flashcards.service';
import { FlashcardsController } from './flashcards.controller';
import { FlashcardDeck } from './entities/flashcard-deck.entity';
import { FlashcardCard } from './entities/flashcard-card.entity';
import { AIModule } from '../ai/ai.module';

import { UserInfoMiddleware } from '../../auth/middleware/user-info.middleware';

@Module({
  imports: [TypeOrmModule.forFeature([FlashcardDeck, FlashcardCard]), AIModule],
  controllers: [FlashcardsController],
  providers: [FlashcardsService],
  exports: [FlashcardsService],
})
export class FlashcardsModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(UserInfoMiddleware).forRoutes(FlashcardsController);
  }
}
