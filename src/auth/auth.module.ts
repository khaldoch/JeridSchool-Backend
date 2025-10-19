import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from 'src/gloabal/UserEntity';
import { JwtStrategy } from './strategies/jwt.strategy';
import { ResendModule } from '../mailgun/resend.module';
import { Admin } from '../modules/user-managment/admin/entities/admin.entity';
import { SuperAdmin } from '../modules/user-managment/super-admin/entities/super-admin.entity';
import { Teacher } from '../modules/user-managment/teacher/entities/teacher.entity';
import { Parent } from '../modules/user-managment/parent/entities/parent.entity';
import { Student } from '../modules/user-managment/student/entities/student.entity';
import { B2CClient } from '../modules/user-managment/b2c-client/entities/b2c-client.entity';
import { AdminModule } from '../modules/user-managment/admin/admin.module';
import { SuperAdminModule } from '../modules/user-managment/super-admin/super-admin.module';
import { TeacherModule } from '../modules/user-managment/teacher/teacher.module';
import { ParentModule } from '../modules/user-managment/parent/parent.module';
import { StudentModule } from '../modules/user-managment/student/student.module';
import { B2CClientModule } from '../modules/user-managment/b2c-client/b2c-client.module';
import { CaptchaModule } from '../common/services/captcha.module';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRATION', '1d'),
        },
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([
      UserEntity,
      Admin,
      SuperAdmin,
      Teacher,
      Parent,
      Student,
      B2CClient,
    ]),
    ResendModule,
    ConfigModule,
    AdminModule,
    SuperAdminModule,
    TeacherModule,
    ParentModule,
    StudentModule,
    B2CClientModule,
    CaptchaModule,
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [AuthService, JwtStrategy, PassportModule],
})
export class AuthModule {}
