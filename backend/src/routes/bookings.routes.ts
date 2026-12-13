import { Router, type RequestHandler } from 'express';
import { createBookingsController } from '../controllers/bookings.controller';
import type { BookingsService } from '../services/bookings.service';

export function createBookingsRouter(
  bookingsService: BookingsService,
  requireAuth: RequestHandler
): Router {
  const router = Router();
  const controller = createBookingsController(bookingsService);

  router.use(requireAuth);

  router.get('/me', controller.listMine);
  router.post('/:id/cancel', controller.cancel);

  return router;
}
