import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CardTemplate } from './entities/card-template.entity';
import { CardTemplateService } from './card-template.service';
import { CardTemplateController } from './card-template.controller';
import { AuthModule } from '../../auth/auth.module'; // Import AuthModule

@Module({
  imports: [
    TypeOrmModule.forFeature([CardTemplate]),
    AuthModule, // Add AuthModule to imports
  ],
  providers: [CardTemplateService],
  controllers: [CardTemplateController],
  exports: [TypeOrmModule, CardTemplateService],
})
export class CardTemplateModule {}
