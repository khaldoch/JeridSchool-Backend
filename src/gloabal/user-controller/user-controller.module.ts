import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { UserControllerController } from './user-controller.controller';
import { PublicUserController } from './public-user.controller';
import { AuthModule } from '@/auth/auth.module';
import { UserInfoMiddleware } from '@/auth/middleware/user-info.middleware';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../UserEntity';
import { Etablissement } from '@/modules/etablissement/entities/etablissement.entity';
import { Card } from '@/modules/card/entities/card.entity';
import { UserModule } from '../user.module'; // Import the UserModule that exports UserRepository

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([UserEntity, Etablissement, Card]),
    UserModule, // Add this line to import the module that provides UserRepository
  ],
  controllers: [UserControllerController, PublicUserController],
  providers: [],
})
export class UserControllerModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(UserInfoMiddleware).forRoutes(UserControllerController);
  }
}
