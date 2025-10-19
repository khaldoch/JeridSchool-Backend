import { Controller, Post, Body, Get, Logger } from '@nestjs/common';
import { MailgunService } from './mailgun.service';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('Mailgun')
@Controller('mailgun')
export class MailgunController {
  private readonly logger = new Logger(MailgunController.name);

  constructor(private readonly mailgunService: MailgunService) {}

  @Get('test-connection')
  @ApiOperation({ summary: 'Test Mailgun connection and configuration' })
  @ApiResponse({ status: 200, description: 'Connection test results' })
  async testConnection() {
    this.logger.log('Testing Mailgun connection');
    return this.mailgunService.testConnection();
  }

  @Post('send-test-email')
  @ApiOperation({ summary: 'Send a test email with credentials' })
  @ApiResponse({ status: 200, description: 'Email sent successfully' })
  async sendTestEmail(
    @Body() body: { email: string; firstname: string; password: string },
  ) {
    this.logger.log(`Sending test email to ${body.email}`);
    return this.mailgunService.sendAccessCredentials(body.email, {
      firstname: body.firstname,
      lastname: 'Test', // You can customize this
      email: body.email,
      password: body.password,
      role: 'Student',
    });
  }

  @Post('test-mailgun')
  @ApiOperation({ summary: 'Test Mailgun by sending a test email' })
  @ApiResponse({ status: 200, description: 'Test results' })
  async testMailgun(@Body() body: { email: string }) {
    this.logger.log(`Testing Mailgun by sending email to ${body.email}`);
    try {
      const result = await this.mailgunService.sendAccessCredentials(
        body.email,
        {
          firstname: 'Test',
          lastname: 'User',
          email: body.email,
          password: 'testpassword123',
          role: 'Test',
        },
      );
      return { success: true, result };
    } catch (error) {
      this.logger.error(`Test failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
        details: error,
      };
    }
  }

  @Post('test-reset-email')
  @ApiOperation({ summary: 'Test password reset email' })
  @ApiResponse({
    status: 200,
    description: 'Password reset email test results',
  })
  async testResetEmail(@Body() body: { email: string }) {
    this.logger.log(`Testing password reset email to ${body.email}`);
    try {
      const result = await this.mailgunService.sendPasswordResetEmail(
        body.email,
        {
          username: 'Test User',
          resetUrl: 'https://jeridschool.tech/reset-password?token=test-token',
        },
      );
      return { success: true, result };
    } catch (error) {
      this.logger.error(`Test failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
        details: error,
      };
    }
  }
}
