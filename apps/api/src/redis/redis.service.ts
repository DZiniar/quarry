import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Redis } from 'ioredis';
import { ENV, type Env } from '../config/env.ts';

export const REDIS = Symbol('REDIS');

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  readonly client: Redis;

  constructor(@Inject(ENV) env: Env) {
    this.client = new Redis(env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: null,
      enableOfflineQueue: false,
    });
  }

  async onModuleInit(): Promise<void> {
    // Redis is optional during local unit work: do not block boot when it is
    // down, the health check reports the real state.
    try {
      await this.client.connect();
    } catch {
      // ignored on purpose
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.quit().catch(() => undefined);
  }

  async ping(): Promise<void> {
    await this.client.ping();
  }
}
