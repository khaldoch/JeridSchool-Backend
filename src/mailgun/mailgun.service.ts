import Mailgun from 'mailgun.js';
import * as FormData from 'form-data';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MailgunService {
  private mg;
  private readonly logger = new Logger(MailgunService.name);
  private readonly domain: string;
  private readonly fromEmail: string;

  constructor(private configService: ConfigService) {
    const mailgun = new Mailgun(FormData);
    const apiKey = 'e01cfd8c32569d84001c804fbc6b34d3';
    this.domain = this.configService.get<string>(
      'MAILGUN_DOMAIN',
      'info.jeridschool.tech',
    );

    // Determine if we should use EU or US endpoint based on domain
    const isEU =
      this.domain.endsWith('.eu') ||
      this.configService.get<string>('MAILGUN_REGION') === 'eu';
    const apiUrl = isEU
      ? 'https://api.eu.mailgun.net'
      : 'https://api.mailgun.net';

    this.fromEmail = this.configService.get<string>(
      'MAILGUN_FROM_EMAIL',
      `info@${this.domain}`,
    );

    if (!apiKey) {
      this.logger.error('MAILGUN_API_KEY is not set in environment variables');
    }

    this.logger.log(
      `Initializing Mailgun with domain: ${this.domain}, API URL: ${apiUrl}`,
    );

    this.mg = mailgun.client({
      username: 'api',
      key: apiKey,
      url: apiUrl,
    });
  }

  async sendAccessCredentials(
    email: string,
    userData: {
      firstname: string;
      lastname: string;
      email: string;
      password: string;
      role?: string; // Optional role parameter
    },
  ) {
    try {
      this.logger.log(`Attempting to send credentials email to: ${email}`);

      // Prepare template variables
      const templateVariables = {
        username: `${userData.firstname} ${userData.lastname}`,
        email: userData.email,
        password: userData.password,
        role: userData.role || 'User',
      };

      // Create HTML fallback in case template doesn't exist
      const htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background-color: #4A90E2; color: white; padding: 10px 20px; text-align: center; }
              .content { padding: 20px; border: 1px solid #ddd; }
              .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #999; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>Welcome to JERID SCHOOL</h1>
              </div>
              <div class="content">
                <p>Hello ${templateVariables.username},</p>
                <p>Your JERID SCHOOL account has been created. Here are your access credentials:</p>
                <p><strong>Role:</strong> ${templateVariables.role}</p>
                <p><strong>Email:</strong> ${templateVariables.email}</p>
                <p><strong>Password:</strong> ${templateVariables.password}</p>
                <p>Please login and change your password as soon as possible.</p>
                <p>Best regards,<br>The JERID SCHOOL Team</p>
              </div>
              <div class="footer">
                <p>This is an automated message, please do not reply.</p>
              </div>
            </div>
          </body>
        </html>
      `;

      // Try to send with template first
      try {
        const data = await this.mg.messages.create(this.domain, {
          from: this.fromEmail,
          to: email,
          subject: 'Your JERID SCHOOL Access Credentials',
          template: 'welcome-credentials', // Try a standard template name
          'h:X-Mailgun-Variables': JSON.stringify(templateVariables),
        });

        this.logger.log(`Email sent successfully with template to ${email}`);
        return data;
      } catch (templateError) {
        // If template fails, fall back to HTML email
        this.logger.warn(
          `Template email failed: ${templateError.message}. Falling back to HTML email.`,
        );

        const data = await this.mg.messages.create(this.domain, {
          from: this.fromEmail,
          to: email,
          subject: 'Your JERID SCHOOL Access Credentials',
          html: htmlContent,
        });

        this.logger.log(`Fallback HTML email sent successfully to ${email}`);
        return data;
      }
    } catch (error) {
      this.logger.error(`Failed to send credentials email: ${error.message}`);
      this.logger.error(`Detailed Mailgun error:`, error);

      // Don't throw, just return error info
      return {
        success: false,
        error: error.message,
        details: error,
      };
    }
  }

  async sendPasswordResetEmail(
    email: string,
    data: {
      username: string;
      resetUrl: string;
    },
  ) {
    try {
      this.logger.log(`Sending password reset email to: ${email}`);

      // Create HTML fallback in case template doesn't exist
      const htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background-color: #4A90E2; color: white; padding: 10px 20px; text-align: center; }
              .content { padding: 20px; border: 1px solid #ddd; }
              .button { display: inline-block; padding: 10px 20px; background-color: #4A90E2; color: white; text-decoration: none; border-radius: 4px; }
              .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #999; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>JERID SCHOOL Password Reset</h1>
              </div>
              <div class="content">
                <p>Hello ${data.username},</p>
                <p>We received a request to reset your password for your JERID SCHOOL account.</p>
                <p>Please click the button below to reset your password:</p>
                <p style="text-align: center;">
                  <a href="${data.resetUrl}" class="button">Reset Password</a>
                </p>
                <p>If you did not request a password reset, please ignore this email or contact support.</p>
                <p>This link will expire in 1 hour.</p>
                <p>Best regards,<br>The JERID SCHOOL Team</p>
              </div>
              <div class="footer">
                <p>This is an automated message, please do not reply.</p>
              </div>
            </div>
          </body>
        </html>
      `;

      // Try to send with template first
      try {
        const result = await this.mg.messages.create(this.domain, {
          from: this.fromEmail,
          to: email,
          subject: 'JERID SCHOOL Password Reset',
          template: 'password-reset', // Try a standard template name
          'h:X-Mailgun-Variables': JSON.stringify({
            USER_NAME: data.username,
            RESET_LINK: data.resetUrl,
          }),
        });

        this.logger.log(
          `Password reset email sent successfully with template to ${email}`,
        );
        return result;
      } catch (templateError) {
        // If template fails, fall back to HTML email
        this.logger.warn(
          `Template email failed: ${templateError.message}. Falling back to HTML email.`,
        );

        const result = await this.mg.messages.create(this.domain, {
          from: this.fromEmail,
          to: email,
          subject: 'JERID SCHOOL Password Reset',
          html: htmlContent,
          text: `Hello ${data.username},\n\nWe received a request to reset your password for your JERID SCHOOL account.\n\nPlease visit the following link to reset your password: ${data.resetUrl}\n\nIf you did not request a password reset, please ignore this email or contact support.\n\nThis link will expire in 1 hour.\n\nBest regards,\nThe JERID SCHOOL Team`,
        });

        this.logger.log(
          `Fallback HTML password reset email sent successfully to ${email}`,
        );
        return result;
      }
    } catch (error) {
      this.logger.error(
        `Failed to send password reset email: ${error.message}`,
      );
      this.logger.error(`Detailed Mailgun error:`, error);

      // Don't throw, just return error info
      return {
        success: false,
        error: error.message,
        details: error,
      };
    }
  }

  /**
   * Test the Mailgun connection and configuration
   * @returns Object with connection status and details
   */
  async testConnection() {
    try {
      this.logger.log('Testing Mailgun connection...');

      // Get domain information to test API key and domain validity
      const domainInfo = await this.mg.domains.get(this.domain);

      // Send a test email to verify sending capabilities
      const testEmail = 'test@example.com'; // This won't actually be sent
      const testResult = await this.mg.validate.get(testEmail);

      return {
        success: true,
        domain: this.domain,
        domainInfo,
        validation: testResult,
        config: {
          apiUrl: this.mg.config.url,
          fromEmail: this.fromEmail,
        },
      };
    } catch (error) {
      this.logger.error(`Mailgun connection test failed: ${error.message}`);

      return {
        success: false,
        error: error.message,
        details: error,
        config: {
          domain: this.domain,
          apiUrl: this.mg.config.url,
          fromEmail: this.fromEmail,
        },
      };
    }
  }
}
