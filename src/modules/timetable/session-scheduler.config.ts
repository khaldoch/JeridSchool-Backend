import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Configuration service for the session scheduler
 * Provides configurable settings for the scheduler to optimize performance
 */
@Injectable()
export class SessionSchedulerConfig {
  /**
   * Interval in minutes between session status updates
   * Default: 5 minutes
   */
  readonly updateIntervalMinutes: number;

  /**
   * Number of sessions to process in a single batch
   * Default: 100 sessions
   */
  readonly batchSize: number;

  /**
   * Maximum number of concurrent batches to process
   * Default: 3 batches
   */
  readonly maxConcurrentBatches: number;

  /**
   * Whether to enable caching of session status calculations
   * Default: true
   */
  readonly enableCaching: boolean;

  /**
   * Time-to-live for cached session status in minutes
   * Default: 10 minutes
   */
  readonly cacheTTLMinutes: number;

  /**
   * Whether to log detailed performance metrics
   * Default: false
   */
  readonly logPerformanceMetrics: boolean;

  /**
   * Maximum time in seconds to wait for a batch to complete
   * Default: 30 seconds
   */
  readonly batchTimeoutSeconds: number;

  /**
   * Number of retries for failed operations
   * Default: 3 retries
   */
  readonly maxRetries: number;

  /**
   * Delay in milliseconds between retries
   * Default: 1000 milliseconds (1 second)
   */
  readonly retryDelayMs: number;

  constructor(private configService: ConfigService) {
    // Load configuration from environment variables with defaults
    this.updateIntervalMinutes = this.getConfigValue(
      'SESSION_UPDATE_INTERVAL_MINUTES',
      5,
    );
    this.batchSize = this.getConfigValue('SESSION_UPDATE_BATCH_SIZE', 100);
    this.maxConcurrentBatches = this.getConfigValue(
      'SESSION_MAX_CONCURRENT_BATCHES',
      3,
    );
    this.enableCaching = this.getConfigValue('SESSION_ENABLE_CACHING', true);
    this.cacheTTLMinutes = this.getConfigValue('SESSION_CACHE_TTL_MINUTES', 10);
    this.logPerformanceMetrics = this.getConfigValue(
      'SESSION_LOG_PERFORMANCE_METRICS',
      false,
    );
    this.batchTimeoutSeconds = this.getConfigValue(
      'SESSION_BATCH_TIMEOUT_SECONDS',
      30,
    );
    this.maxRetries = this.getConfigValue('SESSION_MAX_RETRIES', 3);
    this.retryDelayMs = this.getConfigValue('SESSION_RETRY_DELAY_MS', 1000);
  }

  /**
   * Helper method to get configuration values with proper type conversion
   * @param key The configuration key
   * @param defaultValue The default value if the key is not found
   * @returns The configuration value
   */
  private getConfigValue<T>(key: string, defaultValue: T): T {
    const value = this.configService.get<T>(key);
    return value !== undefined ? value : defaultValue;
  }
}
