import { Injectable, Logger } from '@nestjs/common';
import { DashboardStatsDto } from './dto/dashboard-stats.dto';
import { SystemHealthDto } from './dto/system-health.dto';

@Injectable()
export class DashboardCacheService {
  private readonly logger = new Logger(DashboardCacheService.name);

  // Cache for dashboard stats
  private statsCache: Map<
    string,
    { data: DashboardStatsDto; timestamp: number }
  > = new Map();

  // Cache for system health
  private healthCache: Map<
    string,
    { data: SystemHealthDto; timestamp: number }
  > = new Map();

  // Cache TTL in milliseconds (5 minutes)
  private readonly CACHE_TTL = 5 * 60 * 1000;

  /**
   * Get stats from cache
   * @param cacheKey The cache key (e.g., 'system-wide' or 'school-{etablissementId}')
   * @returns The cached stats or null if not found or expired
   */
  getStats(cacheKey: string): DashboardStatsDto | null {
    const cached = this.statsCache.get(cacheKey);

    if (!cached) {
      return null;
    }

    // Check if cache is expired
    if (Date.now() - cached.timestamp > this.CACHE_TTL) {
      this.logger.debug(`Cache expired for stats: ${cacheKey}`);
      this.statsCache.delete(cacheKey);
      return null;
    }

    this.logger.debug(`Cache hit for stats: ${cacheKey}`);
    return cached.data;
  }

  /**
   * Set stats in cache
   * @param cacheKey The cache key
   * @param data The stats data to cache
   */
  setStats(cacheKey: string, data: DashboardStatsDto): void {
    this.logger.debug(`Caching stats for: ${cacheKey}`);
    this.statsCache.set(cacheKey, {
      data,
      timestamp: Date.now(),
    });
  }

  /**
   * Get system health from cache
   * @param cacheKey The cache key
   * @returns The cached health data or null if not found or expired
   */
  getHealth(cacheKey: string): SystemHealthDto | null {
    const cached = this.healthCache.get(cacheKey);

    if (!cached) {
      return null;
    }

    // Check if cache is expired
    if (Date.now() - cached.timestamp > this.CACHE_TTL) {
      this.logger.debug(`Cache expired for health: ${cacheKey}`);
      this.healthCache.delete(cacheKey);
      return null;
    }

    this.logger.debug(`Cache hit for health: ${cacheKey}`);
    return cached.data;
  }

  /**
   * Set system health in cache
   * @param cacheKey The cache key
   * @param data The health data to cache
   */
  setHealth(cacheKey: string, data: SystemHealthDto): void {
    this.logger.debug(`Caching health for: ${cacheKey}`);
    this.healthCache.set(cacheKey, {
      data,
      timestamp: Date.now(),
    });
  }

  /**
   * Invalidate all caches
   */
  invalidateAll(): void {
    this.logger.debug('Invalidating all caches');
    this.statsCache.clear();
    this.healthCache.clear();
  }

  /**
   * Invalidate stats cache for a specific key
   * @param cacheKey The cache key to invalidate
   */
  invalidateStats(cacheKey: string): void {
    this.logger.debug(`Invalidating stats cache for: ${cacheKey}`);
    this.statsCache.delete(cacheKey);
  }

  /**
   * Invalidate health cache for a specific key
   * @param cacheKey The cache key to invalidate
   */
  invalidateHealth(cacheKey: string): void {
    this.logger.debug(`Invalidating health cache for: ${cacheKey}`);
    this.healthCache.delete(cacheKey);
  }
}
