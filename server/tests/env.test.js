import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// env.js reads process.env when it is imported, so each case imports a fresh copy.
const loadEnv = async () => (await import('../src/config/env.js')).default;

describe('JWT_SECRET configuration', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllEnvs());

  it('refuses to start in production with a missing or publicly known secret', async () => {
    const example = readFileSync(new URL('../.env.example', import.meta.url), 'utf8').match(/^JWT_SECRET=(.+)$/m)[1];
    vi.stubEnv('NODE_ENV', 'production');
    for (const secret of ['', 'dev-only-secret', example, ` ${example} `]) {
      vi.resetModules();
      vi.stubEnv('JWT_SECRET', secret);
      await expect(loadEnv(), `secret: "${secret}"`).rejects.toThrow(/JWT_SECRET/);
    }
  });

  it('accepts a private secret in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('JWT_SECRET', 'a-private-value-used-only-in-this-test');
    expect((await loadEnv()).jwtSecret).toBe('a-private-value-used-only-in-this-test');
  });

  it('allows the example secret in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('JWT_SECRET', 'change-me-to-a-long-random-string');
    expect((await loadEnv()).nodeEnv).toBe('development');
  });
});
