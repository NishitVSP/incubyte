import { Router } from 'express';
import { createHealthController } from '../controllers/health.controller';
import type { HealthService } from '../services/health.service';

export function createHealthRouter(healthService: HealthService): Router {
  const router = Router();
  const controller = createHealthController(healthService);
  router.get('/', controller.check);
  return router;
}
