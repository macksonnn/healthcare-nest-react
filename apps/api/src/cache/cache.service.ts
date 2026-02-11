import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

const CACHE_TTL_PATIENTS_LIST = 30;

@Injectable()
export class CacheService implements OnModuleDestroy {
  private client: Redis | null = null;

  constructor() {
    const host = process.env.REDIS_HOST ?? 'localhost';
    const port = parseInt(process.env.REDIS_PORT ?? '6379', 10);
    this.client = new Redis(port, host, { maxRetriesPerRequest: null });
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.client) return null;
    const raw = await this.client.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return raw as unknown as T;
    }
  }

  async set(key: string, value: unknown, ttlSeconds = CACHE_TTL_PATIENTS_LIST): Promise<void> {
    if (!this.client) return;
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    await this.client.setex(key, ttlSeconds, serialized);
  }

  async del(key: string): Promise<void> {
    if (!this.client) return;
    await this.client.del(key);
  }

  async delByPattern(pattern: string): Promise<void> {
    if (!this.client) return;
    const keys = await this.client.keys(pattern);
    if (keys.length > 0) await this.client.del(...keys);
  }

  getPatientsListCacheKey(page: number, limit: number, search?: string): string {
    const searchPart = search ? `:search:${search}` : '';
    return `patients:list:page:${page}:limit:${limit}${searchPart}`;
  }

  async invalidatePatientsList(): Promise<void> {
    await this.delByPattern('patients:list:*');
  }

  getPatientByIdCacheKey(id: string): string {
    return `patients:id:${id}`;
  }

  async invalidatePatientById(id: string): Promise<void> {
    await this.del(this.getPatientByIdCacheKey(id));
  }
}
