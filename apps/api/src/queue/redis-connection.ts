import type { ConnectionOptions } from 'bullmq';

/** Turn a redis:// URL into BullMQ connection options. */
export function redisConnectionFromUrl(url: string): ConnectionOptions {
  const parsed = new URL(url);

  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    username: parsed.username || undefined,
    password: parsed.password || undefined,
    db: parsed.pathname.length > 1 ? Number(parsed.pathname.slice(1)) : 0,
    ...(parsed.protocol === 'rediss:' ? { tls: {} } : {}),
  };
}
