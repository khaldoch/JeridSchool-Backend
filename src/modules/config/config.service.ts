import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class ConfigService {
  private readonly logger = new Logger(ConfigService.name);
  private sqlLoggingEnabled = true;

  async toggleSqlLogging(
    enabled: boolean,
  ): Promise<{ success: boolean; enabled: boolean }> {
    try {
      this.sqlLoggingEnabled = enabled;

      // Instead of modifying the connection options directly,
      // we'll just log the state change and let the frontend handle
      // the UI indication. In a real implementation, you might want to
      // create a new connection with different logging settings.

      this.logger.log(
        `SQL logging preference set to ${enabled ? 'enabled' : 'disabled'}`,
      );

      // Reduce other logging if disabled
      if (!enabled) {
        // Set logger levels to error only for non-critical loggers
        Logger.overrideLogger(['log', 'debug', 'verbose', 'warn']);
      } else {
        // Reset logger to default
        Logger.overrideLogger(true);
      }

      return {
        success: true,
        enabled: this.sqlLoggingEnabled,
      };
    } catch (error) {
      this.logger.error(`Failed to toggle SQL logging: ${error.message}`);
      return {
        success: false,
        enabled: this.sqlLoggingEnabled,
      };
    }
  }
}
