import type { Queryable } from '../db/pool';

export interface HealthReport {
  status: 'ok' | 'degraded';
  database: 'up' | 'down' | 'skipped';
  timestamp: string;
}

/**
 * Checks application and PostgreSQL readiness.
 */
export class HealthService {
  constructor(private readonly db?: Queryable) {}

  async check(): Promise<HealthReport> {
    if (!this.db) {
      return {
        status: 'ok',
        database: 'skipped',
        timestamp: new Date().toISOString()
      };
    }

    try {
      await this.db.query('SELECT 1');
      return {
        status: 'ok',
        database: 'up',
        timestamp: new Date().toISOString()
      };
    } catch {
      return {
        status: 'degraded',
        database: 'down',
        timestamp: new Date().toISOString()
      };
    }
  }
}
