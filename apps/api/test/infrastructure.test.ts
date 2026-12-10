import { existsSync } from 'node:fs';
import { PrismaPg } from '@prisma/adapter-pg';
import { GenericContainer, Wait } from 'testcontainers';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '../src/generated/prisma/client.ts';

/**
 * Docker-backed smoke test. Skipped on machines without a Docker socket so
 * `pnpm test` still works for pure unit work.
 */
const dockerAvailable = existsSync('/var/run/docker.sock');

describe.skipIf(!dockerAvailable)('infrastructure containers', () => {
  let postgres: Awaited<ReturnType<GenericContainer['start']>>;
  let redis: Awaited<ReturnType<GenericContainer['start']>>;
  let prisma: PrismaClient;
  let redisClient: Redis;

  beforeAll(async () => {
    [postgres, redis] = await Promise.all([
      new GenericContainer('postgres:16-alpine')
        .withEnvironment({
          POSTGRES_USER: 'quarry',
          POSTGRES_PASSWORD: 'quarry',
          POSTGRES_DB: 'quarry',
        })
        .withExposedPorts(5432)
        .withWaitStrategy(
          Wait.forLogMessage('database system is ready to accept connections', 2),
        )
        .start(),
      new GenericContainer('redis:7-alpine')
        .withExposedPorts(6379)
        .withWaitStrategy(Wait.forLogMessage('Ready to accept connections', 1))
        .start(),
    ]);

    const databaseUrl = `postgresql://quarry:quarry@${postgres.getHost()}:${postgres.getMappedPort(5432)}/quarry`;
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: databaseUrl }),
    });

    redisClient = new Redis(
      `redis://${redis.getHost()}:${redis.getMappedPort(6379)}`,
      { maxRetriesPerRequest: null },
    );
  }, 180_000);

  afterAll(async () => {
    await prisma?.$disconnect();
    await redisClient?.quit().catch(() => undefined);
    await Promise.all([postgres?.stop(), redis?.stop()]);
  });

  it('connects to PostgreSQL through the Prisma driver adapter', async () => {
    const result = await prisma.$queryRaw<Array<{ value: number }>>`SELECT 1 AS value`;
    expect(result[0]?.value).toBe(1);
  });

  it('connects to Redis', async () => {
    await expect(redisClient.ping()).resolves.toBe('PONG');
  });
});
