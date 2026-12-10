import type { Env } from '../config/env.ts';
import {
  BaseEmbeddingProvider,
  assertEmbeddingDimensions,
} from './embedding.types.ts';

interface VoyageResponse {
  data: Array<{ embedding: number[]; index: number }>;
}

export class VoyageEmbeddingProvider extends BaseEmbeddingProvider {
  readonly provider = 'voyage' as const;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly batchSize: number;

  constructor(env: Env) {
    super(env.EMBEDDINGS_MODEL, env.EMBEDDINGS_DIMENSIONS);
    this.apiKey = env.EMBEDDINGS_API_KEY as string;
    this.baseUrl = env.VOYAGE_BASE_URL.replace(/\/$/, '');
    this.batchSize = env.EMBEDDINGS_BATCH_SIZE;
  }

  embedDocuments(texts: string[]): Promise<number[][]> {
    return this.embed(texts, 'document');
  }

  async embedQuery(text: string): Promise<number[]> {
    const [vector] = await this.embed([text], 'query');
    return vector as number[];
  }

  private async embed(
    texts: string[],
    inputType: 'document' | 'query',
  ): Promise<number[][]> {
    if (texts.length === 0) return [];

    const vectors: number[][] = [];

    for (let offset = 0; offset < texts.length; offset += this.batchSize) {
      const batch = texts.slice(offset, offset + this.batchSize);
      const response = await fetch(`${this.baseUrl}/v1/embeddings`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          input: batch,
          input_type: inputType,
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(
          `Voyage embeddings failed (${response.status}): ${body.slice(0, 300)}`,
        );
      }

      const payload = (await response.json()) as VoyageResponse;
      const ordered = [...payload.data].sort((a, b) => a.index - b.index);
      vectors.push(...ordered.map((item) => item.embedding));
    }

    assertEmbeddingDimensions(vectors, this.dimensions);
    return vectors;
  }
}
