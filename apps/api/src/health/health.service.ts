import { Inject, Injectable } from '@nestjs/common';
import type { HealthResponse, ServiceStatus } from '@quarry/contracts';
import { PrismaService } from '../prisma/prisma.service.ts';
import { RedisService } from '../redis/redis.service.ts';
import { QdrantService } from '../qdrant/qdrant.service.ts';
import { EMBEDDINGS } from '../embeddings/embedding.types.ts';
import type { EmbeddingProvider } from '../embeddings/embedding.types.ts';
import { LlmService } from '../llm/llm.service.ts';

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly qdrant: QdrantService,
    @Inject(EMBEDDINGS) private readonly embeddings: EmbeddingProvider,
    private readonly llm: LlmService,
  ) {}

  async snapshot(): Promise<HealthResponse> {
    const [postgres, redis, qdrant] = await Promise.all([
      probe(() => this.prisma.ping()),
      probe(() => this.redis.ping()),
      probe(() => this.qdrant.ping()),
    ]);

    const checks = { postgres, redis, qdrant };
    const healthy = Object.values(checks).every((state) => state === 'up');

    return {
      status: healthy ? 'ok' : 'degraded',
      service: 'quarry-api',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      checks,
      features: {
        embeddings: this.embeddings.configured,
        llm: this.llm.configured,
      },
    };
  }
}

async function probe(check: () => Promise<unknown>): Promise<ServiceStatus> {
  try {
    await check();
    return 'up';
  } catch {
    return 'down';
  }
}
