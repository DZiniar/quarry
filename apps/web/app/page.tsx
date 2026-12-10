import type { HealthResponse } from '@quarry/contracts';
import { ChatPanel } from '@/components/chat-panel';
import { QuarryMark } from '@/components/quarry-mark';
import { getHealth } from '@/lib/api';

export const dynamic = 'force-dynamic';

const stack = [
  ['Backend', 'NestJS · TypeScript'],
  ['Frontend', 'Next.js · React'],
  ['Vector DB', 'Qdrant'],
  ['Relational DB', 'PostgreSQL · Prisma'],
  ['Queue', 'Redis · BullMQ'],
  ['Embeddings', 'Voyage AI · OpenAI'],
  ['LLM', 'OpenCode Go'],
  ['Parsing', 'Tree-sitter'],
  ['Validation', 'Zod'],
  ['Testing', 'Vitest · Testcontainers'],
  ['Deployment', 'Docker Compose · GitHub Actions'],
];

export default async function Home() {
  const health = await getHealth();

  return (
    <main className="shell">
      <header className="hero">
        <div className="brand">
          <QuarryMark />
          <p className="eyebrow">Quarry</p>
        </div>
        <h1>Mine your codebase.</h1>
        <p className="lede">
          Quarry parses a repository with tree-sitter, splits it along symbol
          boundaries, embeds the chunks and stores the vectors in Qdrant. Ask a
          question and the answer is grounded in the code you actually ship —
          not in what the model remembers.
        </p>
      </header>

      <section aria-labelledby="health-heading" className="panel">
        <div className="panel-head">
          <h2 id="health-heading">Runtime</h2>
          <StatusBadge health={health} />
        </div>
        <dl className="checks">
          {(['postgres', 'redis', 'qdrant'] as const).map((service) => {
            const state = health?.checks[service] ?? 'down';
            return (
              <div className="check" key={service}>
                <dt>{service}</dt>
                <dd data-state={state}>{state}</dd>
              </div>
            );
          })}
        </dl>
        <p className="hint">
          {health
            ? `Embeddings ${health.features.embeddings ? 'configured' : 'not configured'} · LLM ${health.features.llm ? 'configured' : 'not configured'}`
            : 'API is unreachable. Start it with `pnpm dev` and the infra with `pnpm infra:up`.'}
        </p>
      </section>

      <section aria-labelledby="stack-heading" className="panel">
        <div className="panel-head">
          <h2 id="stack-heading">Stack</h2>
        </div>
        <ul className="stack">
          {stack.map(([area, tools]) => (
            <li key={area}>
              <span>{area}</span>
              <strong>{tools}</strong>
            </li>
          ))}
        </ul>
      </section>

      <ChatPanel llmConfigured={health?.features.llm ?? false} />
    </main>
  );
}

function StatusBadge({ health }: { health: HealthResponse | null }) {
  const label = health ? health.status : 'offline';
  return (
    <span className="badge" data-state={label}>
      {label}
    </span>
  );
}
