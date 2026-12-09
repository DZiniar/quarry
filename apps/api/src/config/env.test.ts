import { describe, expect, it } from 'vitest';
import {
  EnvValidationError,
  envSchema,
  loadEnv,
} from '../config/env.ts';

const minimal = {
  DATABASE_URL: 'postgresql://quarry:quarry@localhost:5432/quarry',
};

describe('loadEnv', () => {
  it('fills local defaults for infra services', () => {
    const env = loadEnv(minimal);

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3001);
    expect(env.REDIS_URL).toBe('redis://localhost:6379');
    expect(env.QDRANT_URL).toBe('http://localhost:6333');
    expect(env.EMBEDDINGS_PROVIDER).toBe('openai');
    expect(env.EMBEDDINGS_DIMENSIONS).toBe(1536);
    expect(env.OPENCODE_BASE_URL).toBe(
      'https://opencode.ai/inference/go/openai/v1',
    );
    expect(env.LLM_MODEL).toBe('hy4-flash');
  });

  it('coerces numeric values from strings', () => {
    const env = loadEnv({
      ...minimal,
      PORT: '8080',
      CHUNK_SIZE: '900',
      CHUNK_OVERLAP: '100',
    });

    expect(env.PORT).toBe(8080);
    expect(env.CHUNK_SIZE).toBe(900);
  });

  it('collects every invalid variable into one error', () => {
    try {
      envSchema.parse({ ...minimal, DATABASE_URL: 'not-a-url', PORT: '0' });
      expect.unreachable('env schema should have failed');
    } catch (error) {
      expect(error).toBeTruthy();
    }

    expect(() =>
      loadEnv({ ...minimal, DATABASE_URL: 'not-a-url', PORT: '0' }),
    ).toThrow(EnvValidationError);
  });

  it('rejects overlapping chunks', () => {
    expect(() =>
      loadEnv({ ...minimal, CHUNK_SIZE: '300', CHUNK_OVERLAP: '300' }),
    ).toThrow(/CHUNK_OVERLAP/);
  });
});
