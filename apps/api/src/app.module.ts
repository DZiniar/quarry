import { Module } from '@nestjs/common';
import { EnvModule } from './config/env.module.ts';
import { PrismaModule } from './prisma/prisma.module.ts';
import { RedisModule } from './redis/redis.module.ts';
import { QdrantModule } from './qdrant/qdrant.module.ts';
import { EmbeddingsModule } from './embeddings/embeddings.module.ts';
import { ParsingModule } from './parsing/parsing.module.ts';
import { LlmModule } from './llm/llm.module.ts';
import { QueueModule } from './queue/queue.module.ts';
import { HealthModule } from './health/health.module.ts';

@Module({
  imports: [
    EnvModule,
    PrismaModule,
    RedisModule,
    QdrantModule,
    EmbeddingsModule,
    ParsingModule,
    LlmModule,
    QueueModule,
    HealthModule,
  ],
})
export class AppModule {}
