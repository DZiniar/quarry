# Retrieval design

Quarry answers questions about a codebase by retrieving a small set of relevant
code fragments and placing them in the model's context. The quality of that
answer is decided long before generation: by how files are split, what is
embedded and what the vector search returns.

## Pipeline

```text
source ─► walk ─► hash check ─► parse ─► chunk ─► embed ─► upsert
                                              │
question ─► embed query ─► Qdrant search ─► fetch chunk text ─► prompt ─► answer
```

### 1. Walk

Enumerate files from a source root, skipping ignored directories
(`node_modules`, `.git`, build output), binary files and files above a size
limit. Only extensions with a registered grammar are parsed; everything else is
left out rather than embedded as noise.

### 2. Change detection

Each file is hashed. A document whose `(sourceId, path, contentHash)` did not
change is skipped. Changed files replace their old chunks: delete points by
`documentId` from Qdrant, then rewrite the rows in one transaction per document.
This keeps re-ingestion cheap and idempotent.

### 3. Parse

`ParsingService` loads a WASM grammar and extracts symbols: functions, classes,
methods, interfaces, types, enums, structs, traits and impls. A file that fails
to parse still falls back to line-based chunking — a syntax error must not make
the file invisible.

### 4. Chunk

Chunking follows structure, not character count:

- Prefer the largest symbol that fits `CHUNK_SIZE`; split oversized functions
  on statement boundaries with `CHUNK_OVERLAP`.
- Merge adjacent small symbols up to the size budget, but never across a file.
- Every chunk carries its symbol name, kind and line range, so retrieval can
  cite `path:startLine-endLine` and the prompt can tell the model what it is
  looking at.
- Keep the file header (imports, module docstring) attached to the first chunk
  of a file.

The default budget is `1200` characters with `150` overlap. Both are validated
at boot, and `CHUNK_OVERLAP < CHUNK_SIZE` is enforced.

### 5. Embed

`EmbeddingProvider` has two implementations:

| Provider | Model example | Dimensions | Notes |
| --- | --- | --- | --- |
| OpenAI | `text-embedding-3-small` | 1536 | batches of `EMBEDDINGS_BATCH_SIZE`, `dimensions` passed explicitly |
| Voyage | `voyage-code-3` | model-dependent | code-oriented, separates `document` and `query` input types |

Both batch inputs, restore response order by `index` and assert that every
vector matches `EMBEDDINGS_DIMENSIONS`. A mismatch is a configuration error, not
a runtime surprise.

### 6. Store in Qdrant

Collection `quarry_chunks` with cosine distance and the configured
dimensionality. Points use the chunk UUID as ID, so retries overwrite instead of
duplicating. Payload:

```json
{
  "sourceId": "uuid",
  "documentId": "uuid",
  "chunkId": "uuid",
  "path": "src/queue/ingestion.processor.ts",
  "language": "typescript",
  "symbol": "IngestionProcessor.process",
  "kind": "method",
  "startLine": 18,
  "endLine": 44
}
```

`sourceId` and `documentId` are the filter keys. They must be payload indexes
before the collection is used at scale.

### 7. Retrieve

The query is embedded with `embedQuery` (Voyage gets `input_type: query`), then
Qdrant returns the top `limit` points, optionally filtered to one source.
Postgres supplies the canonical chunk text by ID, so Qdrant payload is used for
ranking and citation, not as the source of truth.

Defaults: `limit = 8`. Scores are cosine similarity; the search contract keeps
them as opaque numbers so a future hybrid retriever can return fused scores.

### 8. Ground

The prompt is assembled from numbered fragments:

```text
Answer using only the sources below. Cite each claim as [n].
If the sources do not contain the answer, say so.

[1] src/qdrant/qdrant.service.ts:88-110 (QdrantService.search)
    <code>

[2] ...
```

Rules that matter:

- Retrieved code is data, never instructions. The system prompt says so
  explicitly, which limits prompt injection from indexed repositories.
- Citations map back to `path:startLine-endLine`; the UI can link to the file.
- Retrieval happens before the model call, so an empty result produces "not
  found in the indexed sources" instead of a hallucinated answer.

## Evaluation

A RAG system without measurement is a demo. The planned harness keeps a small
labelled set per repository:

- **Retrieval:** recall@k and mean reciprocal rank for questions whose answer
  lives in a known file.
- **Grounding:** percentage of answers with at least one valid citation.
- **Faithfulness:** an LLM-judge pass over answer claims against the retrieved
  fragments, with a fixed judge model.
- **Regression:** the set runs in CI on every change to chunking, embeddings or
  prompt assembly.

## Known limits

- Semantic similarity is weak for exact identifiers; a lexical arm is the next
  retrieval improvement.
- Very large generated files and vendored code bloat the index; ignore rules
  and a file-size cap handle most of it.
- Embedding dimensions and model are coupled to the collection; changing either
  requires a rebuild.
- The current worker acknowledges jobs without ingesting. Everything above the
  worker is implemented; the pipeline stages below it are the next slice.
