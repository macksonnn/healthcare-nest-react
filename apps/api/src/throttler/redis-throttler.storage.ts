import { ThrottlerStorage } from '@nestjs/throttler';
import Redis from 'ioredis';

const PREFIX = 'throttler:';

export class RedisThrottlerStorage implements ThrottlerStorage {
  private client: Redis;

  constructor() {
    const host = process.env.REDIS_HOST ?? 'localhost';
    const port = parseInt(process.env.REDIS_PORT ?? '6379', 10);
    this.client = new Redis(port, host, { maxRetriesPerRequest: null });
  }

  async increment(
    key: string,
    ttl: number,
    _limit: number,
    _blockDuration: number,
    _throttlerName: string,
  ): Promise<{ totalHits: number; timeToExpire: number; isBlocked: boolean; timeToBlockExpire: number }> {
    const redisKey = `${PREFIX}${key}`;
    const value = await this.client.incr(redisKey);
    if (value === 1) await this.client.pexpire(redisKey, ttl);
    const ttlMs = await this.client.pttl(redisKey);
    return {
      totalHits: value,
      timeToExpire: ttlMs,
      isBlocked: false,
      timeToBlockExpire: 0,
    };
  }
}
