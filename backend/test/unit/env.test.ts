import { parseEnv } from '../../src/config/env';

describe('parseEnv', () => {
  it('provides sensible development defaults when optional variables are omitted', () => {
    const env = parseEnv({});
    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(4000);
    expect(env.DATABASE_URL).toContain('postgres://');
    expect(env.JWT_EXPIRES_IN).toBe('7d');
  });

  it('rejects a JWT_SECRET shorter than 16 characters', () => {
    expect(() => parseEnv({ JWT_SECRET: 'too-short' })).toThrow(/JWT_SECRET/);
  });

  it('rejects an out-of-range PORT', () => {
    expect(() => parseEnv({ PORT: '70000' })).toThrow(/PORT/);
  });
});
