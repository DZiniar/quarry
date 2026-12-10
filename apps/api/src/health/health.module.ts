import { Module } from '@nestjs/common';
import { EmbeddingsModule } from '../embeddings/embeddings.module.ts';
import { LlmModule } from '../llm/llm.module.ts';
import { QdrantModule } from '../qdrant/qdrant.module.ts';
import { HealthController } from './health.controller.ts';
import { HealthService } from './health.service.ts';

@Module({
  imports: [QdrantModule, EmbeddingsModule, LlmModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
