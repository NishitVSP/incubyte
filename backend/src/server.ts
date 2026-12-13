import { createApp } from './app';
import { getEnv } from './config/env';
import { runMigrations } from './db/migrator';
import { closePool, getPool } from './db/pool';
import { logger } from './observability/logger';

async function start(): Promise<void> {
  const env = getEnv();
  const pool = getPool();

  await runMigrations(pool);

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info('server_started', { port: env.PORT, env: env.NODE_ENV });
  });

  const shutdown = async (signal: string) => {
    logger.info('server_stopping', { signal });
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void start().catch((err) => {
  logger.error('server_boot_failed', {
    error: err instanceof Error ? err.message : String(err)
  });
  process.exit(1);
});
