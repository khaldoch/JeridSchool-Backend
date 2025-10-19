import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SuperAdminService } from './super-admin.service';
import { SuperAdminController } from './super-admin.controller';
import { UserEntity } from '../../../gloabal/UserEntity';
import { SuperAdminProfile } from './entities/super-admin-profile.entity';
import { UserModule } from '../../../gloabal/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, SuperAdminProfile]),
    UserModule,
  ],
  controllers: [SuperAdminController],
  providers: [SuperAdminService],
  exports: [SuperAdminService],
})
export class SuperAdminModule {}
