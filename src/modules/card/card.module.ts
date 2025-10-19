import { Module, MiddlewareConsumer, forwardRef } from '@nestjs/common';
import { CardService } from './card.service';
import { CardController } from './card.controller';
import { CardEntityModule } from './card-entity.module';
import { EtablissementModule } from '../etablissement/etablissement.module';
import { UserInfoMiddleware } from '../../auth/middleware/user-info.middleware';

@Module({
  imports: [CardEntityModule, forwardRef(() => EtablissementModule)],
  controllers: [CardController],
  providers: [CardService],
  exports: [CardService],
})
export class CardModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(UserInfoMiddleware).forRoutes(CardController);
  }
}
