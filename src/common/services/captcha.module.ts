import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { CaptchaService } from './captcha.service';

@Module({
  imports: [HttpModule, ConfigModule],
  providers: [CaptchaService],
  exports: [CaptchaService],
})
export class CaptchaModule {}
