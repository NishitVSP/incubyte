import { Router, type RequestHandler } from 'express';
import { createBookingsController } from '../controllers/bookings.controller';
import { bookTicketsSchema } from '../controllers/bookings.schemas';
import { createEventsController } from '../controllers/events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema
} from '../controllers/events.schemas';
import { requireAdmin } from '../http/middleware/auth';
import { validateBody, validateQuery } from '../http/middleware/validate';
import type { BookingsService } from '../services/bookings.service';
import type { EventsService } from '../services/events.service';

export function createEventsRouter(
  eventsService: EventsService,
  bookingsService: BookingsService,
  requireAuth: RequestHandler
): Router {
  const router = Router();
  const eventsController = createEventsController(eventsService);
  const bookingsController = createBookingsController(bookingsService);

  router.use(requireAuth);

  // Register static paths before parameterized `/:id` routes
  router.get('/search', validateQuery(searchEventsQuerySchema), eventsController.search);
  router.get('/', validateQuery(listEventsQuerySchema), eventsController.list);
  router.post('/', requireAdmin, validateBody(createEventSchema), eventsController.create);

  router.put('/:id', requireAdmin, validateBody(updateEventSchema), eventsController.update);
  router.delete('/:id', requireAdmin, eventsController.remove);
  router.post(
    '/:id/add-seats',
    requireAdmin,
    validateBody(addSeatsSchema),
    eventsController.addSeats
  );
  router.post('/:id/book', validateBody(bookTicketsSchema), bookingsController.book);

  return router;
}
