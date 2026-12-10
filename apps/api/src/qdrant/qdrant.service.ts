import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { QdrantClient } from '@qdrant/js-client-rest';
import { ENV, type Env } from '../config/env.ts';

export interface QdrantPoint {
  id: string;
  vector: number[];
  payload: Record<string, unknown>;
}

export interface QdrantSearchHit {
  id: string;
  score: number;
  payload: Record<string, unknown> | null;
}

@Injectable()
export class QdrantService implements OnModuleInit {
  private readonly logger = new Logger(QdrantService.name);
  private readonly client: QdrantClient;
  readonly collection: string;
  private ready = false;

  constructor(@Inject(ENV) private readonly env: Env) {
    this.collection = env.QDRANT_COLLECTION;
    this.client = new QdrantClient({
      url: env.QDRANT_URL,
      apiKey: env.QDRANT_API_KEY,
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.ensureCollection();
    } catch (error) {
      this.logger.warn(
        `Qdrant is not reachable at ${this.env.QDRANT_URL}: ${(error as Error).message}`,
      );
    }
  }

  async ensureCollection(): Promise<void> {
    const { collections } = await this.client.getCollections();
    const exists = collections.some((item) => item.name === this.collection);

    if (!exists) {
      await this.client.createCollection(this.collection, {
        vectors: {
          size: this.env.EMBEDDINGS_DIMENSIONS,
          distance: 'Cosine',
        },
      });
      this.logger.log(
        `Created Qdrant collection "${this.collection}" (${this.env.EMBEDDINGS_DIMENSIONS} dimensions)`,
      );
    }

    this.ready = true;
  }

  async ping(): Promise<void> {
    await this.client.getCollections();
  }

  async upsert(points: QdrantPoint[]): Promise<void> {
    if (points.length === 0) return;
    await this.ensureReady();
    await this.client.upsert(this.collection, { wait: true, points });
  }

  async removeByDocument(documentId: string): Promise<void> {
    await this.ensureReady();
    await this.client.delete(this.collection, {
      wait: true,
      filter: {
        must: [{ key: 'documentId', match: { value: documentId } }],
      },
    });
  }

  async search(
    vector: number[],
    limit: number,
    sourceId?: string,
  ): Promise<QdrantSearchHit[]> {
    await this.ensureReady();
    const result = await this.client.query(this.collection, {
      query: vector,
      limit,
      with_payload: true,
      ...(sourceId
        ? {
            filter: {
              must: [{ key: 'sourceId', match: { value: sourceId } }],
            },
          }
        : {}),
    });

    return result.points.map((hit) => ({
      id: String(hit.id),
      score: hit.score,
      payload: (hit.payload ?? null) as Record<string, unknown> | null,
    }));
  }

  private async ensureReady(): Promise<void> {
    if (!this.ready) {
      await this.ensureCollection();
    }
  }
}
