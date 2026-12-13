import http from 'node:http';
import { createApp } from './app';
import { getEnv } from './config/env';
import { runMigrations } from './db/migrator';
import { closePool, getPool } from './db/pool';
import { logger } from './observability/logger';
import { createRealtimeServer, createSocketNotifier } from './realtime/io';

async function start(): Promise<void> {
  const env = getEnv();
  const pool = getPool();

  await runMigrations(pool);

  const httpServer = http.createServer();
  const io = createRealtimeServer(httpServer, {
    jwtSecret: env.JWT_SECRET,
    corsOrigin: env.CORS_ORIGIN
  });
  const notifier = createSocketNotifier(io);

  const app = createApp({ notifier });
  httpServer.on('request', app);

  httpServer.listen(env.PORT, () => {
    logger.info('server_started', { port: env.PORT, env: env.NODE_ENV });
  });

  const shutdown = async (signal: string) => {
    logger.info('server_stopping', { signal });
    io.close();
    httpServer.close(async () => {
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
