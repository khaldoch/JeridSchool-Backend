import { Module } from '@nestjs/common';
import { MailgunService } from './mailgun.service';
import { MailgunController } from './mailgun.controller';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule],
  controllers: [MailgunController],
  providers: [MailgunService],
  exports: [MailgunService],
})
export class MailgunModule {}
