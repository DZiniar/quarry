import { Global, Module } from '@nestjs/common';
import { REDIS, RedisService } from './redis.service.ts';

@Global()
@Module({
  providers: [RedisService, { provide: REDIS, useExisting: RedisService }],
  exports: [RedisService, REDIS],
})
export class RedisModule {}
