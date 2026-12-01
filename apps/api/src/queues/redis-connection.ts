import { Logger } from '@nestjs/common';
import { Redis } from 'ioredis';

/**
 * Shared Redis connection for BullMQ. Errors are logged, never thrown:
 * the api keeps serving HTTP while queues are reconnecting.
 */
export function createRedisConnection(url: string): Redis {
  const logger = new Logger('Redis');
  const redis = new Redis(url, { maxRetriesPerRequest: null, enableOfflineQueue: false });
  redis.on('error', (error: Error) => logger.warn(error.message));
  return redis;
}
