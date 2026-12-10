# Architecture

Quarry is two runtimes and three stores. The API owns ingestion and retrieval;
the web app is a thin, server-rendered surface over it. Nothing in the browser
talks to Postgres, Qdrant or a model provider directly.

## System

```text
Browser ──► Next.js (:3000) ──/backend/*──► NestJS (:3001) ──► OpenCode Go
                                              │
                    ┌─────────────────────────┼─────────────────────────┐
                    ▼                         ▼                         ▼
              PostgreSQL                 Redis + BullMQ             Qdrant
          sources · documents           ingestion queue            vectors +
          chunks · jobs                 retries · progress         payload
```

## Request flow

**Health.** `GET /api/health` fans out three probes with `Promise.all`: a
Prisma `SELECT 1`, a Redis `PING` and a Qdrant collection listing. A failing
optional integration marks the service `degraded`; it never throws. The same
response carries feature flags (`embeddings`, `llm`) derived from whether the
relevant API keys are present, so the UI can explain what is off.

**Chat.** `POST /api/chat` validates with the shared Zod schema, forwards the
message to the OpenAI-compatible OpenCode Go endpoint and returns text, model
name and token usage. When no key is configured the controller answers `503`
with a readable message. Retrieval will be inserted in front of this call, not
inside it: the LLM client should stay a dumb gateway.

**Web.** Server components call the API over the private `API_URL`; browser
requests go to `/backend/*`, which Next rewrites to `/api/*`. The public origin
never exposes the API host.

## Data model

```text
Workspace 1──n Source 1──n Document 1──n Chunk
                     └──n IngestionJob
```

- **Source** is the unit a user adds: a file tree, a URL or pasted text.
- **Document** is one parsed file with `contentHash` for change detection and
  `(sourceId, path)` uniqueness for idempotent re-ingestion.
- **Chunk** is one embedding unit with its `position`, `tokenCount` and the
  matching `qdrantPointId`. Postgres is authoritative; Qdrant is derived.
- **IngestionJob** tracks lifecycle (`QUEUED → RUNNING → DONE | FAILED`),
  progress and the last error.

Keeping chunk text in Postgres as well as Qdrant is intentional: rebuilds and
reconciliation are possible without re-reading the source, and retrieved
payloads are auditable.

## Design decisions

**OpenCode Go as the only model gateway.** The service speaks the OpenAI Chat
Completions protocol against `OPENCODE_BASE_URL`. There is no provider-specific
client for generation, so changing models is an environment change. Embeddings
are separate because they have their own provider interface.

**Postgres + Qdrant, not one store for both.** Metadata, filters, joins and job
state belong in a relational database. Approximate nearest-neighbour search
belongs in a vector engine. Each store is used for what it is good at, and the
`qdrantPointId` column is the bridge.

**Prisma 7 driver adapter.** Connection URLs live in `prisma.config.ts` for the
CLI and are passed to `PrismaPg` at runtime. The generated client is TypeScript
ESM with `.ts` import specifiers; the API build rewrites them via
`rewriteRelativeImportExtensions`.

**WASM tree-sitter.** No native toolchain is needed on the host. Grammars come
from `tree-sitter-wasms` and are resolved from the API working directory, which
keeps Docker and local runs on the same path.

**Zod at every boundary.** Environment variables, HTTP bodies and shared
contracts are all validated. Env validation collects every issue at once
instead of failing on the first missing variable.

## Scaling path

- Qdrant HNSW is the default index; payload indexes on `sourceId` and
  `documentId` keep filtered search cheap as collections grow.
- Ingestion is already a queue, so workers can scale horizontally and be
  rate-limited per embedding provider.
- Retrieval can add a lexical arm (BM25 or Qdrant sparse vectors) and fuse
  ranks; the search contract already returns a plain score.
- The API is stateless apart from its stores, so it sits behind a load
  balancer without session affinity.

## Failure modes

| Failure | Behaviour |
| --- | --- |
| Qdrant unreachable at boot | Warning, health `degraded`, chat still works |
| Redis unreachable | Health `degraded`; ingestion cannot start |
| Embedding key missing | Provider reports `configured: false`; ingest refuses with a clear error |
| LLM key missing | Chat returns `503`; the rest of the app is unaffected |
| Dimension mismatch | Provider asserts vector length; the collection must be recreated |
| Partial ingestion | Job is marked `FAILED` with the error; points for the document are replaced on retry |

## Further reading

- [`RAG.md`](RAG.md) — ingestion, retrieval and evaluation.
- [`BRAND.md`](BRAND.md) — identity and assets.
