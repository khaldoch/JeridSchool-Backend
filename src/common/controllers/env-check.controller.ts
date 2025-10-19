import { Controller, Get, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { Public } from '../../auth/decorators/public.decorator';

@ApiTags('Debug')
@Controller('env-check')
export class EnvCheckController {
  private readonly logger = new Logger(EnvCheckController.name);

  constructor(private readonly configService: ConfigService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Check environment variables',
    description: 'For debugging purposes only',
  })
  async checkEnv(): Promise<any> {
    try {
      // Get Cloudflare Turnstile keys
      const siteKey = this.configService.get<string>(
        'CLOUDFLARE_TURNSTILE_SITE_KEY',
      );
      const secretKey = this.configService.get<string>(
        'CLOUDFLARE_TURNSTILE_SECRET_KEY',
      );

      // Log the keys for debugging
      this.logger.log(
        `CLOUDFLARE_TURNSTILE_SITE_KEY: ${siteKey ? `${siteKey.substring(0, 10)}...` : 'NOT SET'}`,
      );
      this.logger.log(
        `CLOUDFLARE_TURNSTILE_SECRET_KEY: ${secretKey ? `${secretKey.substring(0, 10)}...` : 'NOT SET'}`,
      );

      // Check if the keys are set
      const siteKeySet = !!siteKey;
      const secretKeySet = !!secretKey;

      // Check if the keys match the expected format
      const siteKeyFormat = siteKey?.startsWith('0x4AAAAAA');
      const secretKeyFormat = secretKey?.startsWith('0x4AAAAAA');

      // Check if the keys are a matching pair
      const keysMatch =
        siteKey?.substring(0, 10) === secretKey?.substring(0, 10);

      // Get all environment variables
      const env = process.env;
      const envKeys = Object.keys(env);

      // Filter for Cloudflare keys
      const cloudflareKeys = envKeys.filter((key) =>
        key.includes('CLOUDFLARE'),
      );

      return {
        cloudflare: {
          siteKey: {
            set: siteKeySet,
            value: siteKey ? `${siteKey.substring(0, 10)}...` : null,
            length: siteKey?.length || 0,
            format: siteKeyFormat,
          },
          secretKey: {
            set: secretKeySet,
            value: secretKey ? `${secretKey.substring(0, 10)}...` : null,
            length: secretKey?.length || 0,
            format: secretKeyFormat,
          },
          keysMatch,
        },
        environment: {
          NODE_ENV: process.env.NODE_ENV || 'not set',
          cloudflareKeys,
        },
        configService: {
          working: true,
        },
        process: {
          env: {
            CLOUDFLARE_TURNSTILE_SITE_KEY: process.env
              .CLOUDFLARE_TURNSTILE_SITE_KEY
              ? `${process.env.CLOUDFLARE_TURNSTILE_SITE_KEY.substring(0, 10)}...`
              : 'NOT SET',
            CLOUDFLARE_TURNSTILE_SECRET_KEY: process.env
              .CLOUDFLARE_TURNSTILE_SECRET_KEY
              ? `${process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY.substring(0, 10)}...`
              : 'NOT SET',
          },
        },
      };
    } catch (error) {
      this.logger.error(`Error checking environment: ${error.message}`);

      return {
        success: false,
        message: 'Error checking environment',
        error: error.toString(),
      };
    }
  }
}
