<p align="center">
  <img src="docs/brand/quarry-banner.svg" alt="Quarry — retrieval-augmented code intelligence" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-d98a5f"></a>
  <img alt="Node.js 22.12+" src="https://img.shields.io/badge/node-%E2%89%A522.12-15181c">
  <img alt="TypeScript 6" src="https://img.shields.io/badge/typescript-6-15181c">
  <img alt="Qdrant" src="https://img.shields.io/badge/vectors-Qdrant-d98a5f">
  <img alt="RAG" src="https://img.shields.io/badge/pipeline-RAG-15181c">
</p>

# Quarry

**Ask your codebase.** Quarry is a retrieval-augmented knowledge service for
source code: it parses a repository with tree-sitter, cuts it along symbol
boundaries, embeds the chunks and keeps the vectors in **Qdrant**. Questions are
answered by a model that receives the retrieved code as context, so the answer
is grounded in the files you actually ship.

Most code assistants stuff a whole repository into a prompt and hope for the
best. Quarry takes the other road: a real ingestion pipeline, a real vector
index and a narrow, inspectable retrieval step before generation.

> **Status: reference implementation.** The vertical slice boots, migrates,
> queues jobs, parses code, embeds text and talks to the model. The ingestion
> worker and retrieval-backed chat are the next slice; see
> [What works today](#what-works-today) for the exact boundary.

## Why Quarry

- **Code is not prose.** Chunks follow functions, classes and types, not fixed
  character windows, so a retrieved fragment usually compiles on its own.
- **Vectors are the index, not the product.** Qdrant stores embeddings and
  filterable payload (`sourceId`, `documentId`, `path`) side by side; Postgres
  remains the source of truth for sources, documents, chunks and jobs.
- **Providers are replaceable.** OpenAI and Voyage AI embeddings sit behind one
  interface; the chat model is reached through the OpenAI-compatible OpenCode
  Go gateway, so a model swap is an environment change.
- **Failure is visible.** Every optional integration degrades instead of
  blocking boot, and `/api/health` reports exactly which dependency is down.

## Architecture

```text
                     ┌──────────────────────────────────────────────┐
  repository ──────► │ ingest                                       │
                     │  walk files → tree-sitter → symbol chunks    │
                     │  → embeddings (OpenAI / Voyage)              │
                     └───────────────┬──────────────────────────────┘
                                     │ vectors + payload
                     ┌───────────────▼──────────────┐
                     │ Qdrant                       │
                     │  collection: quarry_chunks   │
                     │  cosine · 1536d · payload    │
                     └───────────────┬──────────────┘
                                     │ top-k
  question ──────────────────────────┤
                     ┌───────────────▼──────────────┐
                     │ grounded prompt              │
                     │  retrieved chunks + metadata │
                     └───────────────┬──────────────┘
                     ┌───────────────▼──────────────┐
                     │ OpenCode Go (OpenAI API)     │
                     └──────────────────────────────┘

  PostgreSQL / Prisma: workspaces · sources · documents · chunks · jobs
  Redis / BullMQ:      ingestion queue and worker
  Next.js:             health panel and chat surface
```

| Layer | Choice |
| --- | --- |
| API | NestJS 12 (ESM), TypeScript 6, global `/api` prefix |
| Web | Next.js 16 App Router, React 19 |
| Relational store | PostgreSQL 16, Prisma 7 with `@prisma/adapter-pg` |
| Vector store | Qdrant, collection bootstrapped from `EMBEDDINGS_DIMENSIONS` |
| Queue | Redis 7 + BullMQ via `@nestjs/bullmq` |
| Embeddings | OpenAI and Voyage AI behind one provider interface |
| Parsing | `web-tree-sitter` with WASM grammars for TS/TSX/JS/Python/Go/Rust |
| LLM gateway | OpenCode Go, OpenAI Chat Completions protocol |
| Contracts | Zod schemas shared by the API and the web app |
| Testing | Vitest, Testcontainers for PostgreSQL and Redis |
| Delivery | Multi-stage Dockerfiles, Compose profiles, GitHub Actions |

## What works today

| Capability | State |
| --- | --- |
| Environment validation with every issue reported at once | ✅ |
| PostgreSQL schema and first migration | ✅ |
| Qdrant collection bootstrap, upsert, search, delete by document | ✅ |
| Tree-sitter parsing and symbol extraction | ✅ |
| OpenAI and Voyage embedding providers with batching and dimension checks | ✅ |
| BullMQ ingestion queue and worker wiring | ✅ (worker acknowledges only) |
| Health probes for Postgres, Redis and Qdrant | ✅ |
| OpenCode chat endpoint | ✅ (plain completion, no retrieval yet) |
| Next.js health and chat surface | ✅ |
| Symbol-aware chunker, ingestion pipeline, `POST /api/search` | 🚧 next |
| RAG chat with citations | 🚧 next |

The boundary is deliberate: the infrastructure is real and testable before the
pipeline is filled in. See [`docs/RAG.md`](docs/RAG.md) for the full retrieval
design, including chunking rules, payload schema, evaluation and the failure
modes the pipeline has to handle.

## Quick start

Requirements: Node.js ≥ 22.12, pnpm 10, Docker.

```bash
cp .env.example .env
# fill OPENCODE_API_KEY (https://opencode.ai/console) and, optionally,
# EMBEDDINGS_API_KEY
pnpm install
pnpm infra:up            # PostgreSQL :5433, Redis :6380, Qdrant :6333
pnpm db:generate         # Prisma client into apps/api/src/generated
pnpm db:migrate          # apply the first migration
pnpm dev                 # API :3001, web :3000
```

Open <http://localhost:3000>. Without `OPENCODE_API_KEY` the API still boots and
the chat endpoint answers `503` with a clear message instead of failing on
startup.

Full stack in Docker:

```bash
docker compose --profile app up --build
```

Host ports are shifted so Quarry does not collide with other local stacks
(`5433`, `6380`, `6333`, `3001`, `3000`).

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Postgres, Redis and Qdrant probes plus feature flags |
| `GET` | `/api/health/live` | Liveness, no dependencies |
| `POST` | `/api/chat` | OpenCode completion; body `{ "message": "…", "system": "…" }` |

The browser never sees `API_URL`: Next rewrites `/backend/*` to `/api/*` on the
server.

## Vector store

Quarry creates its Qdrant collection on boot (`QDRANT_COLLECTION`, default
`quarry_chunks`) with cosine distance and the dimensionality declared by
`EMBEDDINGS_DIMENSIONS`. Points carry a deterministic ID plus filterable
payload:

```json
{
  "sourceId": "…",
  "documentId": "…",
  "path": "apps/api/src/qdrant/qdrant.service.ts",
  "language": "typescript",
  "symbol": "QdrantService.search",
  "startLine": 88,
  "endLine": 110
}
```

Search accepts a query vector, a limit and an optional `sourceId` filter. The
collection is created only when absent; changing dimensions after the first
boot requires recreating it. Payload indexes on `sourceId` and `documentId` are
part of the ingestion slice.

## Data model

`Workspace → Source → Document → Chunk`, plus `IngestionJob` for progress and
retries. Documents keep `contentHash` so re-ingestion can skip unchanged files;
chunks keep `qdrantPointId` so Postgres and Qdrant stay reconcilable. The Prisma
schema in `apps/api/prisma/schema.prisma` is the source of truth.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Build contracts, then API and web in watch mode |
| `pnpm build` | Build contracts, API and web |
| `pnpm typecheck` | Build contracts, then typecheck every workspace |
| `pnpm lint` | oxlint across workspaces |
| `pnpm test` | Vitest: env schema, tree-sitter parsing, Testcontainers smoke test |
| `pnpm db:generate` / `db:migrate` / `db:deploy` | Prisma client and migrations |
| `pnpm infra:up` / `infra:down` | Start/stop local infrastructure |

Testcontainers tests are skipped automatically when `/var/run/docker.sock` is
missing.

## Environment

| Variable | Default | Notes |
| --- | --- | --- |
| `DATABASE_URL` | — | required, `postgresql://…` |
| `REDIS_URL` | `redis://localhost:6379` | BullMQ and health |
| `QDRANT_URL` | `http://localhost:6333` | |
| `QDRANT_COLLECTION` | `quarry_chunks` | created on boot if missing |
| `EMBEDDINGS_PROVIDER` | `openai` | `openai` or `voyage` |
| `EMBEDDINGS_MODEL` | `text-embedding-3-small` | `voyage-code-3` for Voyage |
| `EMBEDDINGS_DIMENSIONS` | `1536` | must match model and collection |
| `EMBEDDINGS_API_KEY` | — | without it embeddings report "not configured" |
| `OPENCODE_API_KEY` | — | OpenCode console key |
| `OPENCODE_BASE_URL` | `https://opencode.ai/inference/go/openai/v1` | OpenAI-compatible |
| `LLM_MODEL` | `hy4-flash` | any model available on OpenCode Go |
| `CHUNK_SIZE` / `CHUNK_OVERLAP` | `1200` / `150` | validated by Zod |

## Repository layout

```text
apps/
  api/                 NestJS service
    prisma/            schema, migrations
    src/
      config/          Zod environment loading
      embeddings/      provider interface, OpenAI, Voyage, factory
      health/          dependency probes and feature flags
      llm/             OpenCode client and chat route
      parsing/         tree-sitter parsing and symbols
      prisma/          PrismaService on the pg adapter
      qdrant/          collection bootstrap, upsert, search
      queue/           BullMQ queue, producer, worker
      redis/           ioredis connection for health
  web/                 Next.js app (health + chat)
packages/
  contracts/           shared Zod schemas and types
docs/
  ARCHITECTURE.md      system design and decisions
  RAG.md               retrieval design, evaluation, failure modes
  BRAND.md             identity and assets
```

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — request flow, data model,
  design decisions, failure modes.
- [`docs/RAG.md`](docs/RAG.md) — ingestion and retrieval design.
- [`AGENTS.md`](AGENTS.md) — fast path for coding agents.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — local workflow and commit rules.

## Roadmap

1. **Ingestion.** Walk a source, skip unchanged files by hash, parse, chunk
   along symbols, embed in batches, upsert with payload.
2. **Sources API.** `POST /api/sources`, `GET /api/sources/:id`, job progress.
3. **Search API.** `POST /api/search` with source filters and stable scores.
4. **RAG chat.** Retrieve, build a grounded prompt, stream the answer with
   file-and-line citations.
5. **Evaluation.** A small labelled question set per repository, recall@k and
   answer faithfulness in CI.

## License

MIT © 2026 Denys Ziniar. See [`LICENSE`](LICENSE).
