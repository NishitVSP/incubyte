import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import { getEnv } from '../config/env';

export interface Queryable {
  query<R extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
  ): Promise<QueryResult<R>>;
}

let sharedPool: Pool | null = null;

/**
 * Creates a configured PostgreSQL connection pool for the given connection string.
 */
export function createPool(connectionString = getEnv().DATABASE_URL): Pool {
  return new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000
  });
}

/**
 * Returns the process-wide PostgreSQL pool, creating it on first use.
 */
export function getPool(): Pool {
  if (!sharedPool) {
    sharedPool = createPool();
  }
  return sharedPool;
}

/**
 * Closes and resets the process-wide PostgreSQL pool.
 */
export async function closePool(): Promise<void> {
  if (sharedPool) {
    await sharedPool.end();
    sharedPool = null;
  }
}

export type DbClient = Pool | PoolClient;
