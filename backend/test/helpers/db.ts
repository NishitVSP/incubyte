import type { Pool } from 'pg';
import { getEnv } from '../../src/config/env';
import { runMigrations } from '../../src/db/migrator';
import { createPool } from '../../src/db/pool';

/**
 * Resolves the PostgreSQL test pool, runs migrations, and exposes reset/teardown helpers.
 */
export async function setupTestDb(): Promise<{
  pool: Pool;
  reset: () => Promise<void>;
  close: () => Promise<void>;
}> {
  const env = getEnv();
  const connectionString = env.TEST_DATABASE_URL ?? env.DATABASE_URL;
  const pool = createPool(connectionString);

  await runMigrations(pool);

  return {
    pool,
    async reset() {
      await pool.query('TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE');
    },
    async close() {
      await pool.end();
    }
  };
}
