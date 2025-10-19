import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Ip,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterStudentDto } from './dto/register-student.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Request } from 'express';
import { Public } from '../auth/decorators/public.decorator';
import { CaptchaService } from '../common/services/captcha.service';

// Define a custom interface that extends Request to include the user property
interface RequestWithUser extends Request {
  user: any; // You could use a more specific type based on your User entity
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private captchaService: CaptchaService,
  ) {}

  @Post('login')
  @Public()
  @ApiOperation({ summary: 'Log in a user' })
  @ApiResponse({ status: 200, description: 'User logged in successfully.' })
  @ApiResponse({ status: 401, description: 'Invalid credentials.' })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('refresh-token')
  @Public()
  @ApiOperation({
    summary: 'Refresh access token',
    description: 'Get a new access token using a refresh token',
  })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully.' })
  @ApiResponse({
    status: 401,
    description: 'Invalid or expired refresh token.',
  })
  async refreshToken(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refreshToken(refreshTokenDto.refresh_token);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Logout a user',
    description: 'Invalidate the current user token',
  })
  @ApiResponse({ status: 200, description: 'Logged out successfully.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async logout(@Req() req: RequestWithUser) {
    const userId = req.user.id;
    return this.authService.logout(userId);
  }

  @Post('forgot-password')
  @Public()
  @ApiOperation({
    summary: 'Request password reset',
    description: 'Send an email with a password reset link to the user',
  })
  @ApiResponse({
    status: 200,
    description: 'Password reset email sent successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto.email);
  }

  @Post('reset-password')
  @Public()
  @ApiOperation({
    summary: 'Reset password',
    description: 'Reset user password using token received in email',
  })
  @ApiResponse({ status: 200, description: 'Password reset successfully' })
  @ApiResponse({ status: 400, description: 'Bad request or invalid token' })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or expired token',
  })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(
      resetPasswordDto.token,
      resetPasswordDto.password,
    );
  }

  @Post('register')
  @Public()
  @ApiOperation({
    summary: 'Register a new student',
    description:
      'Create a new student account and return authentication tokens',
  })
  @ApiResponse({
    status: 201,
    description: 'Student registered successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request or validation error',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        error: { type: 'string', example: 'Bad Request' },
        message: { type: 'string', example: 'Email or CIN already exists' },
      },
    },
  })
  async register(@Body() registerStudentDto: RegisterStudentDto) {
    return this.authService.registerStudent(registerStudentDto);
  }

  @Post('verify-captcha')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify a Cloudflare Turnstile captcha token',
    description: 'Verify the validity of a captcha token',
  })
  @ApiResponse({
    status: 200,
    description: 'Token verification result',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Token verified successfully' },
      },
    },
  })
  async verifyCaptcha(@Body() body: { token: string }, @Ip() ip: string) {
    try {
      const { token } = body;

      console.log(
        'Auth verify-captcha called with token:',
        token ? `${token.substring(0, 20)}...` : 'none',
      );
      console.log('Secret key configured:', !!this.captchaService['secretKey']);

      if (this.captchaService['secretKey']) {
        console.log(
          'Secret key prefix:',
          this.captchaService['secretKey'].substring(0, 10) + '...',
        );
        console.log(
          'Secret key length:',
          this.captchaService['secretKey'].length,
        );
      }

      if (!token) {
        console.warn('No token provided for captcha validation');
        return {
          success: false,
          message: 'No token provided',
        };
      }

      // For development/testing, allow bypassing captcha validation
      if (
        process.env.NODE_ENV === 'development' &&
        token === 'bypass-captcha-for-testing'
      ) {
        console.log('Bypassing captcha validation in development mode');
        return {
          success: true,
          message: 'Token verified successfully (bypass mode)',
        };
      }

      console.log(
        `Verifying captcha token: ${token.substring(0, 20)}... from IP: ${ip || 'unknown'}`,
      );

      // Use the debug version to get more information
      const debugResult = await this.captchaService[
        'validateTurnstileTokenDebug'
      ](token, ip);
      console.log('Debug validation result:', JSON.stringify(debugResult));

      const isValid =
        debugResult.success && debugResult.data && debugResult.data.success;

      if (isValid) {
        console.log('Captcha validation successful');
        return {
          success: true,
          message: 'Token verified successfully',
        };
      } else {
        console.warn('Captcha validation failed');
        console.warn(
          'Error codes:',
          debugResult.data && debugResult.data['error-codes'],
        );
        return {
          success: false,
          message: 'Invalid token. Please refresh the page and try again.',
          debug: {
            errorCodes: debugResult.data && debugResult.data['error-codes'],
            secretKeyConfigured: !!this.captchaService['secretKey'],
            secretKeyLength: this.captchaService['secretKey']?.length || 0,
          },
        };
      }
    } catch (error) {
      console.error('Error verifying captcha token:', error);
      return {
        success: false,
        message: 'Error verifying token: ' + (error.message || 'Unknown error'),
        error: error.toString(),
      };
    }
  }

  @Post('dev-verify-captcha')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Development-only captcha verification',
    description: 'Always returns success in development mode',
  })
  async devVerifyCaptcha() {
    // Only allow in development mode
    if (process.env.NODE_ENV !== 'development') {
      return {
        success: false,
        message: 'This endpoint is only available in development mode',
      };
    }

    return {
      success: true,
      message: 'Development mode: Captcha verification bypassed',
      env: {
        NODE_ENV: process.env.NODE_ENV,
      },
    };
  }

  @Post('debug-captcha')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Debug Cloudflare Turnstile captcha token validation',
    description: 'Detailed debug information for captcha token validation',
  })
  async debugCaptcha(@Body() body: { token: string }, @Ip() ip: string) {
    try {
      const { token } = body;

      if (!token) {
        return {
          success: false,
          message: 'No token provided',
          env: {
            NODE_ENV: process.env.NODE_ENV,
            secretKeyConfigured: !!this.captchaService['secretKey'],
            secretKeyLength: this.captchaService['secretKey']?.length || 0,
          },
        };
      }

      // Get detailed validation information
      const result = await this.captchaService['validateTurnstileTokenDebug'](
        token,
        ip,
      );

      // Add environment information
      result.env = {
        NODE_ENV: process.env.NODE_ENV,
        secretKeyConfigured: !!this.captchaService['secretKey'],
        secretKeyLength: this.captchaService['secretKey']?.length || 0,
        secretKeyPrefix:
          this.captchaService['secretKey']?.substring(0, 5) || '',
      };

      return result;
    } catch (error) {
      console.error('Error debugging captcha token:', error);
      return {
        success: false,
        message: 'Error debugging token',
        error: error.toString(),
        stack: error.stack,
        env: {
          NODE_ENV: process.env.NODE_ENV,
          secretKeyConfigured: !!this.captchaService['secretKey'],
          secretKeyLength: this.captchaService['secretKey']?.length || 0,
        },
      };
    }
  }
}
