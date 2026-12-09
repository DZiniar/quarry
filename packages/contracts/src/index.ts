import { z } from 'zod';

/** Source kinds the service can index. */
export const sourceKinds = ['file', 'url', 'text'] as const;
export const sourceKindSchema = z.enum(sourceKinds);
export type SourceKind = z.infer<typeof sourceKindSchema>;

export const ingestionStatuses = [
  'queued',
  'running',
  'done',
  'failed',
] as const;
export const ingestionStatusSchema = z.enum(ingestionStatuses);
export type IngestionStatus = z.infer<typeof ingestionStatusSchema>;

export const createSourceSchema = z.object({
  workspaceId: z.string().min(1),
  kind: sourceKindSchema,
  title: z.string().min(1).max(200),
  uri: z.string().min(1).optional(),
  content: z.string().min(1).optional(),
});
export type CreateSourceInput = z.infer<typeof createSourceSchema>;

export const sourceSchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  kind: sourceKindSchema,
  title: z.string(),
  uri: z.string().nullable(),
  documentCount: z.number().int().nonnegative(),
  createdAt: z.string(),
});
export type Source = z.infer<typeof sourceSchema>;

export const chunkSchema = z.object({
  id: z.string(),
  documentId: z.string(),
  position: z.number().int().nonnegative(),
  content: z.string(),
  tokenCount: z.number().int().nonnegative(),
});
export type Chunk = z.infer<typeof chunkSchema>;

export const searchQuerySchema = z.object({
  query: z.string().min(1).max(2_000),
  limit: z.coerce.number().int().min(1).max(50).default(8),
  sourceId: z.string().optional(),
});
export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const searchHitSchema = z.object({
  chunkId: z.string(),
  documentId: z.string(),
  path: z.string(),
  score: z.number(),
  content: z.string(),
});
export type SearchHit = z.infer<typeof searchHitSchema>;

export const chatRequestSchema = z.object({
  message: z.string().min(1).max(8_000),
  system: z.string().max(8_000).optional(),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const chatResponseSchema = z.object({
  text: z.string(),
  model: z.string(),
  usage: z
    .object({
      input: z.number().int().nonnegative(),
      output: z.number().int().nonnegative(),
    })
    .optional(),
});
export type ChatResponse = z.infer<typeof chatResponseSchema>;

export const serviceStatusSchema = z.enum(['up', 'down']);
export type ServiceStatus = z.infer<typeof serviceStatusSchema>;

export const healthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string(),
  version: z.string(),
  timestamp: z.string(),
  checks: z.object({
    postgres: serviceStatusSchema,
    redis: serviceStatusSchema,
    qdrant: serviceStatusSchema,
  }),
  features: z.object({
    embeddings: z.boolean(),
    llm: z.boolean(),
  }),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

/** Name of the BullMQ queue that runs ingestion jobs. */
export const INGESTION_QUEUE = 'ingestion';

export const ingestionJobSchema = z.object({
  sourceId: z.string(),
});
export type IngestionJob = z.infer<typeof ingestionJobSchema>;
