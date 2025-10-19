import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class ResendService {
  private resend: Resend;
  private readonly logger = new Logger(ResendService.name);
  private readonly fromEmail: string;

  constructor() {
    const apiKey = 're_VhTsEECh_2YuD97F3g77mmEpUvSTEAxqo'; // Hardcoded for testing.
    this.fromEmail = 'info@jeridschool.tech'; // Hardcoded for testing.

    this.resend = new Resend(apiKey);
  }

  async sendAccessCredentials(
    email: string,
    userData: {
      firstname: string;
      lastname: string;
      email: string;
      password: string;
      role?: string;
    },
  ) {
    try {
      this.logger.log(`Attempting to send credentials email to: ${email}`);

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
                <p>Hello ${userData.firstname} ${userData.lastname},</p>
                <p>Your JERID SCHOOL account has been created. Here are your access credentials:</p>
                <p><strong>Role:</strong> ${userData.role || 'User'}</p>
                <p><strong>Email:</strong> ${userData.email}</p>
                <p><strong>Password:</strong> ${userData.password}</p>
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

      const data = await this.resend.emails.send({
        from: this.fromEmail,
        to: email,
        subject: 'Your JERID SCHOOL Access Credentials',
        html: htmlContent,
      });

      this.logger.log(`Email sent successfully to ${email}`);
      return data;
    } catch (error) {
      this.logger.error(`Failed to send credentials email: ${error.message}`);
      this.logger.error(`Detailed Resend error:`, error);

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

      const result = await this.resend.emails.send({
        from: this.fromEmail,
        to: email,
        subject: 'JERID SCHOOL Password Reset',
        html: htmlContent,
      });

      this.logger.log(`Password reset email sent successfully to ${email}`);
      return result;
    } catch (error) {
      this.logger.error(
        `Failed to send password reset email: ${error.message}`,
      );
      this.logger.error(`Detailed Resend error:`, error);

      return {
        success: false,
        error: error.message,
        details: error,
      };
    }
  }

  async testConnection() {
    try {
      this.logger.log('Testing Resend connection...');

      // Send a test email to verify sending capabilities
      const testEmail = 'test@example.com';
      const testResult = await this.resend.emails.send({
        from: this.fromEmail,
        to: testEmail,
        subject: 'Test Email',
        html: '<p>This is a test email from JERID SCHOOL</p>',
      });

      return {
        success: true,
        fromEmail: this.fromEmail,
        testResult,
      };
    } catch (error) {
      this.logger.error(`Resend connection test failed: ${error.message}`);

      return {
        success: false,
        error: error.message,
        details: error,
        config: {
          fromEmail: this.fromEmail,
        },
      };
    }
  }
}
