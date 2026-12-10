export const EMBEDDINGS = Symbol('EMBEDDINGS');

export interface EmbeddingProvider {
  readonly provider: 'openai' | 'voyage';
  readonly model: string;
  readonly dimensions: number;
  /** False when no API key is configured; calls then reject. */
  readonly configured: boolean;
  embedDocuments(texts: string[]): Promise<number[][]>;
  embedQuery(text: string): Promise<number[]>;
}

export function assertEmbeddingDimensions(
  vectors: number[][],
  expected: number,
): void {
  for (const vector of vectors) {
    if (vector.length !== expected) {
      throw new Error(
        `Embedding dimensions mismatch: expected ${expected}, got ${vector.length}`,
      );
    }
  }
}

export abstract class BaseEmbeddingProvider implements EmbeddingProvider {
  abstract readonly provider: 'openai' | 'voyage';
  readonly configured = true;

  constructor(
    readonly model: string,
    readonly dimensions: number,
  ) {}

  abstract embedDocuments(texts: string[]): Promise<number[][]>;
  abstract embedQuery(text: string): Promise<number[]>;
}

export class UnavailableEmbeddingProvider implements EmbeddingProvider {
  readonly configured = false;

  constructor(
    readonly provider: 'openai' | 'voyage',
    readonly model: string,
    readonly dimensions: number,
  ) {}

  embedDocuments(): Promise<number[][]> {
    return Promise.reject(this.error());
  }

  embedQuery(): Promise<number[]> {
    return Promise.reject(this.error());
  }

  private error(): Error {
    return new Error(
      `Embeddings (${this.provider}) are not configured: set EMBEDDINGS_API_KEY`,
    );
  }
}
