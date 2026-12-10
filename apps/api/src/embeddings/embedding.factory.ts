import type { Env } from '../config/env.ts';
import type { EmbeddingProvider } from './embedding.types.ts';
import { UnavailableEmbeddingProvider } from './embedding.types.ts';
import { OpenAiEmbeddingProvider } from './openai.provider.ts';
import { VoyageEmbeddingProvider } from './voyage.provider.ts';

export function createEmbeddingProvider(env: Env): EmbeddingProvider {
  if (!env.EMBEDDINGS_API_KEY) {
    return new UnavailableEmbeddingProvider(
      env.EMBEDDINGS_PROVIDER,
      env.EMBEDDINGS_MODEL,
      env.EMBEDDINGS_DIMENSIONS,
    );
  }

  return env.EMBEDDINGS_PROVIDER === 'voyage'
    ? new VoyageEmbeddingProvider(env)
    : new OpenAiEmbeddingProvider(env);
}
