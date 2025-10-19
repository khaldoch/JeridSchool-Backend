import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Logger,
  Req,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { Public } from '../../auth/decorators/public.decorator';
import { Request } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';

@ApiTags('Debug')
@Controller()
export class DirectVerifyController {
  private readonly logger = new Logger(DirectVerifyController.name);
  private readonly cloudflareVerifyUrl =
    'https://challenges.cloudflare.com/turnstile/v0/siteverify';

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  @Post('direct-verify-proxy')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Directly verify a Cloudflare Turnstile token',
    description: 'For debugging purposes only',
  })
  @UseInterceptors(FileInterceptor('token'))
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        token: { type: 'string' },
      },
    },
  })
  async directVerify(@Body() body: any, @Req() request: Request): Promise<any> {
    try {
      // Handle both JSON and form data
      let token = body.token;

      // If token is not in the JSON body, check if it's in form data
      if (!token && request.body && typeof request.body === 'object') {
        token = request.body.token;
      }

      // If token is still not found, check if it's in the form data
      if (!token && request.body && request.body.token) {
        token = request.body.token;
      }

      // If token is still not found, check if it's in the query params
      if (!token && request.query && request.query.token) {
        token = request.query.token as string;
      }

      this.logger.log(`Request body: ${JSON.stringify(body)}`);
      this.logger.log(`Request raw body: ${JSON.stringify(request.body)}`);

      // Log all possible places where the token might be
      this.logger.log(`Possible token locations:`);
      this.logger.log(`- body.token: ${body.token || 'not found'}`);
      this.logger.log(
        `- request.body.token: ${request.body?.token || 'not found'}`,
      );
      this.logger.log(
        `- request.query.token: ${request.query?.token || 'not found'}`,
      );

      if (!token) {
        return {
          success: false,
          message: 'No token provided',
          receivedBody: body,
          receivedRawBody: request.body,
        };
      }

      this.logger.log(`Directly verifying token: ${token.substring(0, 20)}...`);

      // Get the secret key from environment variables
      const secretKey = this.configService.get<string>(
        'CLOUDFLARE_TURNSTILE_SECRET_KEY',
      );
      const siteKey = this.configService.get<string>(
        'CLOUDFLARE_TURNSTILE_SITE_KEY',
      );

      this.logger.log(`Environment variables:`);
      this.logger.log(
        `- CLOUDFLARE_TURNSTILE_SITE_KEY: ${siteKey ? `${siteKey.substring(0, 10)}...` : 'NOT SET'}`,
      );
      this.logger.log(
        `- CLOUDFLARE_TURNSTILE_SECRET_KEY: ${secretKey ? `${secretKey.substring(0, 10)}...` : 'NOT SET'}`,
      );

      if (!secretKey) {
        return {
          success: false,
          message: 'CLOUDFLARE_TURNSTILE_SECRET_KEY is not set',
          env: {
            NODE_ENV: process.env.NODE_ENV,
            secretKeyConfigured: false,
            siteKeyConfigured: !!siteKey,
          },
        };
      }

      // Log the secret key prefix for debugging
      this.logger.log(
        `Using secret key with prefix: ${secretKey.substring(0, 10)}...`,
      );

      const formData = new URLSearchParams();
      formData.append('secret', secretKey);
      formData.append('response', token);

      this.logger.log(
        `Sending request to Cloudflare Turnstile API: ${this.cloudflareVerifyUrl}`,
      );

      const response = await firstValueFrom(
        this.httpService.post(this.cloudflareVerifyUrl, formData, {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }),
      );

      const data = response.data;

      this.logger.log(
        `Cloudflare Turnstile API response: ${JSON.stringify(data)}`,
      );

      return {
        success: data.success,
        data: data,
        request: {
          url: this.cloudflareVerifyUrl,
          token: token.substring(0, 10) + '...',
          secretKeyPrefix: secretKey.substring(0, 10) + '...',
        },
        env: {
          NODE_ENV: process.env.NODE_ENV,
          secretKeyConfigured: true,
          secretKeyLength: secretKey.length,
          siteKeyConfigured: !!siteKey,
          siteKeyLength: siteKey?.length || 0,
          keysMatch: siteKey?.substring(0, 10) === secretKey?.substring(0, 10),
        },
      };
    } catch (error) {
      this.logger.error(`Error directly verifying token: ${error.message}`);

      return {
        success: false,
        message: 'Error verifying token',
        error: error.toString(),
        stack: error.stack,
        env: {
          NODE_ENV: process.env.NODE_ENV,
        },
      };
    }
  }
}
