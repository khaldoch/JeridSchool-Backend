import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ConfigService } from './config.service';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';

@Controller('config')
export class ConfigController {
  constructor(private readonly configService: ConfigService) {}

  @UseGuards(JwtAuthGuard)
  @Post('toggle-logging')
  async toggleLogging(@Body() body: { enabled: boolean }) {
    return this.configService.toggleSqlLogging(body.enabled);
  }
}
