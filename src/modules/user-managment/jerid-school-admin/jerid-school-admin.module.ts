import { Module, forwardRef } from '@nestjs/common';
import { JeridSchoolAdminService } from './jerid-school-admin.service';
import { JeridSchoolAdminController } from './jerid-school-admin.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../../../gloabal/UserEntity';
import { JeridSchoolAdminProfile } from './entities/jerid-school-admin-profile.entity';
import { UserModule } from '../../../gloabal/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, JeridSchoolAdminProfile]),
    forwardRef(() => UserModule),
  ],
  controllers: [JeridSchoolAdminController],
  providers: [JeridSchoolAdminService],
})
export class JeridSchoolAdminModule {}
