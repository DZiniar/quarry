import { Module } from '@nestjs/common';
import { ENV, type Env } from '../config/env.ts';
import { createEmbeddingProvider } from './embedding.factory.ts';
import { EMBEDDINGS } from './embedding.types.ts';

@Module({
  providers: [
    {
      provide: EMBEDDINGS,
      useFactory: (env: Env) => createEmbeddingProvider(env),
      inject: [ENV],
    },
  ],
  exports: [EMBEDDINGS],
})
export class EmbeddingsModule {}
