import OpenAI from 'openai';
import type { Env } from '../config/env.ts';
import {
  BaseEmbeddingProvider,
  assertEmbeddingDimensions,
} from './embedding.types.ts';

export class OpenAiEmbeddingProvider extends BaseEmbeddingProvider {
  readonly provider = 'openai' as const;
  private readonly client: OpenAI;
  private readonly batchSize: number;

  constructor(env: Env) {
    super(env.EMBEDDINGS_MODEL, env.EMBEDDINGS_DIMENSIONS);
    this.client = new OpenAI({ apiKey: env.EMBEDDINGS_API_KEY });
    this.batchSize = env.EMBEDDINGS_BATCH_SIZE;
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    return this.embed(texts);
  }

  embedQuery(text: string): Promise<number[]> {
    return this.embed([text]).then((vectors) => vectors[0] as number[]);
  }

  private async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const vectors: number[][] = [];

    for (let offset = 0; offset < texts.length; offset += this.batchSize) {
      const batch = texts.slice(offset, offset + this.batchSize);
      const response = await this.client.embeddings.create({
        model: this.model,
        input: batch,
        dimensions: this.dimensions,
      });

      const ordered = [...response.data].sort((a, b) => a.index - b.index);
      vectors.push(...ordered.map((item) => item.embedding));
    }

    assertEmbeddingDimensions(vectors, this.dimensions);
    return vectors;
  }
}
