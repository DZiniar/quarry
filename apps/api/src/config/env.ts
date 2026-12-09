import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().default('redis://localhost:6379'),
  QDRANT_URL: z.string().url().default('http://localhost:6333'),
  QDRANT_API_KEY: z.string().optional(),
  QDRANT_COLLECTION: z.string().min(1).default('quarry_chunks'),

  EMBEDDINGS_PROVIDER: z.enum(['openai', 'voyage']).default('openai'),
  EMBEDDINGS_API_KEY: z.string().optional(),
  EMBEDDINGS_MODEL: z.string().min(1).default('text-embedding-3-small'),
  EMBEDDINGS_DIMENSIONS: z.coerce.number().int().min(1).default(1536),
  EMBEDDINGS_BATCH_SIZE: z.coerce.number().int().min(1).max(256).default(64),
  VOYAGE_BASE_URL: z.string().url().default('https://api.voyageai.com'),

  OPENCODE_API_KEY: z.string().optional(),
  OPENCODE_BASE_URL: z
    .string()
    .url()
    .default('https://opencode.ai/inference/go/openai/v1'),
  LLM_MODEL: z.string().min(1).default('hy4-flash'),
  LLM_TIMEOUT_MS: z.coerce.number().int().min(1_000).default(120_000),

  CHUNK_SIZE: z.coerce.number().int().min(200).default(1_200),
  CHUNK_OVERLAP: z.coerce.number().int().min(0).default(150),
});

export type Env = z.infer<typeof envSchema>;

export class EnvValidationError extends Error {
  constructor(readonly issues: string[]) {
    super(`Invalid environment:\n${issues.map((issue) => `  - ${issue}`).join('\n')}`);
    this.name = 'EnvValidationError';
  }
}

/** Parse and validate environment variables. Throws with every issue at once. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    throw new EnvValidationError(
      result.error.issues.map((issue) => {
        const path = issue.path.join('.') || '(root)';
        return `${path}: ${issue.message}`;
      }),
    );
  }

  if (result.data.CHUNK_OVERLAP >= result.data.CHUNK_SIZE) {
    throw new EnvValidationError([
      'CHUNK_OVERLAP must be smaller than CHUNK_SIZE',
    ]);
  }

  return result.data;
}

export const ENV = Symbol('ENV');
