import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { getEnv } from './config/env';
import { getPool } from './db/pool';
import { createAuthMiddleware } from './http/middleware/auth';
import { errorHandler, notFoundHandler } from './http/middleware/errorHandler';
import { requestIdMiddleware } from './http/middleware/requestId';
import { requestLoggerMiddleware } from './http/middleware/requestLogger';
import { PgBookingRepository } from './repositories/bookings.repo';
import { PgEventRepository } from './repositories/events.repo';
import { PgUserRepository } from './repositories/users.repo';
import { createAuthRouter } from './routes/auth.routes';
import { createBookingsRouter } from './routes/bookings.routes';
import { createEventsRouter } from './routes/events.routes';
import { createHealthRouter } from './routes/health.routes';
import { noopNotifier, type RealtimeNotifier } from './realtime/notify';
import { AuthService } from './services/auth.service';
import { BookingsService } from './services/bookings.service';
import { EventsService } from './services/events.service';
import { HealthService } from './services/health.service';

export interface AppDependencies {
  jwtSecret?: string;
  corsOrigin?: string;
  notifier?: RealtimeNotifier;
  authService?: AuthService;
  eventsService?: EventsService;
  bookingsService?: BookingsService;
  healthService?: HealthService;
}

/**
 * Composes the Express application with security middleware, routes, and error handlers.
 */
export function createApp(deps: AppDependencies = {}): Express {
  const env = getEnv();
  const jwtSecret = deps.jwtSecret ?? env.JWT_SECRET;
  const corsOrigin = deps.corsOrigin ?? env.CORS_ORIGIN;

  let pool: ReturnType<typeof getPool> | null = null;
  const resolvePool = () => {
    if (!pool) pool = getPool();
    return pool;
  };

  const notifier = deps.notifier ?? noopNotifier;
  const authService =
    deps.authService ??
    new AuthService(new PgUserRepository(resolvePool()), {
      jwtSecret,
      jwtExpiresIn: env.JWT_EXPIRES_IN
    });
  const eventsService =
    deps.eventsService ??
    new EventsService(new PgEventRepository(resolvePool()), undefined, notifier);
  const bookingsService =
    deps.bookingsService ??
    new BookingsService(new PgBookingRepository(resolvePool()), undefined, notifier);
  const healthService = deps.healthService ?? new HealthService(resolvePool());

  const app = express();
  const requireAuth = createAuthMiddleware(jwtSecret);

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigin.split(',').map((item) => item.trim()),
      credentials: true
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestIdMiddleware);
  app.use(requestLoggerMiddleware);

  app.use('/api/health', createHealthRouter(healthService));
  app.use('/api/auth', createAuthRouter(authService, requireAuth));
  app.use('/api/events', createEventsRouter(eventsService, bookingsService, requireAuth));
  app.use('/api/bookings', createBookingsRouter(bookingsService, requireAuth));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
