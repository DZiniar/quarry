# Quarry — agent guide

Codebase knowledge service: tree-sitter parsing, embeddings and Qdrant
retrieval over a repository, with answers through OpenCode Go. Read
`README.md` first for the product summary and commands; `docs/ARCHITECTURE.md`
and `docs/RAG.md` carry the design. This file is the fast path.

## Invariants

- ESM everywhere in the API (`"type": "module"`, `module: nodenext`). Relative
  imports carry `.ts` extensions; `rewriteRelativeImportExtensions` turns them
  into `.js` at build time. Do not remove those extensions.
- NestJS 12 requires TypeScript 6. TypeScript 7 has no programmatic compiler
  API and breaks `nest build`.
- Prisma 7: connection URLs live in `apps/api/prisma.config.ts`, the runtime
  uses `PrismaPg`; generated client lives in `apps/api/src/generated/prisma`
  (gitignored) and must be generated before typecheck/build.
- All external input crosses Zod. Use the schemas in `@quarry/contracts` for
  request/response shapes; env validation lives in
  `apps/api/src/config/env.ts`.
- Optional integrations must not block boot: embeddings without a key become
  an "unavailable" provider, Qdrant/Redis failures only degrade health.
- The browser never sees `API_URL`; Next rewrites `/backend/*` to `/api/*`.
- Postgres is the source of truth. Qdrant is derived and keyed by
  `qdrantPointId`; never let payload text replace the `chunks` table.

## Don't do

- Don't switch the API back to CommonJS or downgrade Nest to 11 without
  agreement; the stack is pinned deliberately.
- Don't add a second ORM, queue library or vector client.
- Don't commit `.env`, generated Prisma client, `.next`, `dist` or
  `*.tsbuildinfo`.
- Don't call OpenAI/Anthropic directly for chat. OpenCode Go
  (`OPENCODE_BASE_URL`) is the LLM gateway.
- Don't chunk by fixed character windows where a symbol boundary exists; the
  retrieval quality depends on structural chunks.

## Commands

```bash
pnpm install
pnpm db:generate
pnpm infra:up        # postgres:5433, redis:6380, qdrant:6333
pnpm db:migrate
pnpm dev
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

`pnpm test` runs the Testcontainers smoke test when
`/var/run/docker.sock` exists. On NixOS the Prisma engine binaries are not
available locally: run `prisma generate` / `migrate` inside Docker (the image
build does this) or on another Linux host.

## Where things go

| Change | Location |
| --- | --- |
| HTTP route | `apps/api/src/<domain>/<domain>.controller.ts`, register module in `app.module.ts` |
| Queue job | `apps/api/src/queue/`, `INGESTION_QUEUE` in `@quarry/contracts` |
| Embeddings provider | `apps/api/src/embeddings/` (implement `EmbeddingProvider`, wire in `embedding.factory.ts`) |
| Parsing grammar | `GRAMMARS` and `SYMBOL_KINDS` in `apps/api/src/parsing/parsing.service.ts` |
| Vector payload / search | `apps/api/src/qdrant/qdrant.service.ts`, document the payload in `docs/RAG.md` |
| Shared contract | `packages/contracts/src/index.ts`, then rebuild the package |
| Web screen | `apps/web/app/`, components in `apps/web/components/` |
| Brand asset | `docs/brand/`, palette in `docs/BRAND.md` |

## Current boundary

The queue worker acknowledges jobs; it does not ingest yet. The intended
pipeline is parse -> chunk -> embed -> Qdrant upsert, then retrieval-backed
chat. Keep the models in `apps/api/prisma/schema.prisma` as the source of truth
and add migrations with `pnpm db:migrate`.
