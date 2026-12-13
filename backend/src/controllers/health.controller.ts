import type { Request, Response } from 'express';
import type { HealthService } from '../services/health.service';

export function createHealthController(healthService: HealthService) {
  return {
    async check(_req: Request, res: Response): Promise<void> {
      const report = await healthService.check();
      const statusCode = report.status === 'ok' ? 200 : 503;
      res.status(statusCode).json(report);
    }
  };
}
