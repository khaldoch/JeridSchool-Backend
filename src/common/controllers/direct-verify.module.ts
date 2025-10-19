import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { DirectVerifyController } from './direct-verify.controller';
import { EnvCheckController } from './env-check.controller';

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [DirectVerifyController, EnvCheckController],
})
export class DirectVerifyModule {}
