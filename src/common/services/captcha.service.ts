import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class CaptchaService {
  private readonly logger = new Logger(CaptchaService.name);
  private readonly cloudflareVerifyUrl =
    'https://challenges.cloudflare.com/turnstile/v0/siteverify';
  private readonly secretKey: string;
  private readonly siteKey: string;
  private readonly isProduction: boolean;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.secretKey = this.configService.get<string>(
      'CLOUDFLARE_TURNSTILE_SECRET_KEY',
    );
    this.siteKey = this.configService.get<string>(
      'CLOUDFLARE_TURNSTILE_SITE_KEY',
    );
    this.isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';

    // Log configuration on service initialization
    this.logConfiguration();
  }

  /**
   * Log the current Cloudflare Turnstile configuration
   * This helps with debugging configuration issues
   */
  private logConfiguration(): void {
    this.logger.log('Initializing Cloudflare Turnstile captcha service');
    this.logger.log(
      `Environment: ${this.isProduction ? 'Production' : 'Development'}`,
    );

    if (!this.secretKey) {
      this.logger.error(
        'CLOUDFLARE_TURNSTILE_SECRET_KEY is not set. Captcha validation will fail.',
      );
    } else {
      this.logger.log(
        `CLOUDFLARE_TURNSTILE_SECRET_KEY is configured (prefix: ${this.secretKey.substring(0, 10)}...)`,
      );
    }

    if (!this.siteKey) {
      this.logger.warn('CLOUDFLARE_TURNSTILE_SITE_KEY is not set.');
    } else {
      this.logger.log(
        `CLOUDFLARE_TURNSTILE_SITE_KEY is configured (prefix: ${this.siteKey.substring(0, 10)}...)`,
      );
    }
  }

  /**
   * Validate a Cloudflare Turnstile token
   * @param token The token from the client-side captcha widget
   * @param ip The IP address of the client (optional)
   * @returns Promise<boolean> True if the token is valid, false otherwise
   */
  async validateTurnstileToken(token: string, ip?: string): Promise<boolean> {
    try {
      this.logger.log(
        `Validating captcha token: ${token ? token.substring(0, 10) + '...' : 'none'}`,
      );

      // Check if we're in development mode and should bypass validation
      if (!this.isProduction && process.env.BYPASS_CAPTCHA === 'true') {
        this.logger.warn('Development mode: Bypassing captcha validation');
        return true;
      }

      // Validate configuration
      if (!this.secretKey) {
        this.logger.error('CLOUDFLARE_TURNSTILE_SECRET_KEY is not set');

        // In production, this is a critical error
        if (this.isProduction) {
          this.logger.error(
            'CRITICAL: Secret key missing in production environment',
          );
        }

        return false;
      }

      if (!token) {
        this.logger.error('No token provided for captcha validation');
        return false;
      }

      // Prepare form data for Cloudflare API
      const formData = new URLSearchParams();
      formData.append('secret', this.secretKey);
      formData.append('response', token);

      if (ip) {
        formData.append('remoteip', ip);
      }

      this.logger.log(
        `Sending request to Cloudflare Turnstile API with token: ${token.substring(0, 10)}...`,
      );

      try {
        // Add timeout to prevent hanging
        const response = await firstValueFrom(
          this.httpService.post(this.cloudflareVerifyUrl, formData, {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            timeout: this.isProduction ? 10000 : 30000, // Longer timeout for development
          }),
        );

        const data = response.data;

        if (data.success) {
          this.logger.log('Captcha validation successful');
          return true;
        } else {
          const errorCodes = data['error-codes'] || [];
          this.logger.warn(
            `Captcha validation failed: ${JSON.stringify(errorCodes)}`,
          );

          // Log specific error information for debugging
          if (errorCodes.includes('invalid-input-secret')) {
            this.logger.error('CRITICAL: The secret key provided is invalid');
          } else if (errorCodes.includes('invalid-input-response')) {
            this.logger.warn('The captcha token is invalid or has expired');
          } else if (errorCodes.includes('timeout-or-duplicate')) {
            this.logger.warn(
              'The captcha token has already been verified or has timed out',
            );
          }

          return false;
        }
      } catch (error) {
        // Enhanced error logging
        this.logger.error(`Error validating captcha: ${error.message}`);

        if (error.response) {
          this.logger.error(`Response status: ${error.response.status}`);
          this.logger.error(
            `Response data: ${JSON.stringify(error.response.data || {})}`,
          );
        } else if (error.request) {
          this.logger.error('No response received from Cloudflare API');
          this.logger.error(
            `Request timeout: ${error.code === 'ECONNABORTED'}`,
          );
        }

        // In production, any error means validation failed
        return false;
      }
    } catch (error) {
      this.logger.error(
        `Error in captcha validation process: ${error.message}`,
      );
      if (error.stack) {
        this.logger.error(`Stack trace: ${error.stack}`);
      }

      // In production, any error means validation failed
      return false;
    }
  }

  /**
   * Debug version of the validateTurnstileToken method
   * This method provides detailed information about the validation process
   * Useful for troubleshooting captcha issues
   *
   * @param token The token from the client-side captcha widget
   * @param ip The IP address of the client (optional)
   * @returns Promise<any> Detailed information about the validation process
   */
  async validateTurnstileTokenDebug(token: string, ip?: string): Promise<any> {
    try {
      this.logger.log(
        `Debug validation for token: ${token ? token.substring(0, 10) + '...' : 'none'}`,
      );

      // Check configuration
      const configInfo = {
        secretKey: {
          configured: !!this.secretKey,
          length: this.secretKey?.length || 0,
          prefix: this.secretKey
            ? this.secretKey.substring(0, 10) + '...'
            : 'NOT SET',
        },
        siteKey: {
          configured: !!this.siteKey,
          length: this.siteKey?.length || 0,
          prefix: this.siteKey
            ? this.siteKey.substring(0, 10) + '...'
            : 'NOT SET',
        },
        environment: {
          nodeEnv: process.env.NODE_ENV || 'not set',
          isProduction: this.isProduction,
        },
      };

      if (!this.secretKey) {
        return {
          success: false,
          error: 'CLOUDFLARE_TURNSTILE_SECRET_KEY is not set',
          config: configInfo,
        };
      }

      if (!token) {
        return {
          success: false,
          error: 'No token provided for captcha validation',
          config: configInfo,
        };
      }

      const formData = new URLSearchParams();
      formData.append('secret', this.secretKey);
      formData.append('response', token);

      if (ip) {
        formData.append('remoteip', ip);
      }

      try {
        const response = await firstValueFrom(
          this.httpService.post(this.cloudflareVerifyUrl, formData, {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            timeout: this.isProduction ? 10000 : 30000, // Longer timeout for development
          }),
        );

        return {
          success: true,
          data: response.data,
          request: {
            url: this.cloudflareVerifyUrl,
            token: token.substring(0, 10) + '...',
            ip: ip || 'not provided',
          },
          config: configInfo,
          timestamp: new Date().toISOString(),
        };
      } catch (error) {
        return {
          success: false,
          error: error.message,
          response: error.response?.data || 'No response data',
          request: {
            url: this.cloudflareVerifyUrl,
            token: token.substring(0, 10) + '...',
            ip: ip || 'not provided',
          },
          config: configInfo,
          timestamp: new Date().toISOString(),
          errorDetails: {
            code: error.code,
            isTimeout: error.code === 'ECONNABORTED',
            status: error.response?.status,
            statusText: error.response?.statusText,
          },
        };
      }
    } catch (error) {
      this.logger.error(`Error in debug validation: ${error.message}`);

      return {
        success: false,
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString(),
      };
    }
  }
}
