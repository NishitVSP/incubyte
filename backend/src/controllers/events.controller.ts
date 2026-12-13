import type { NextFunction, Request, Response } from 'express';
import { unauthorized } from '../http/errors';
import type { EventSearchInput, EventsService } from '../services/events.service';

export function createEventsController(eventsService: EventsService) {
  return {
    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        if (!req.auth) throw unauthorized();
        const event = await eventsService.createEvent(req.body, req.auth.userId);
        res.status(201).json({ event });
      } catch (err) {
        next(err);
      }
    },

    async list(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const query = (req.validatedQuery ?? {}) as { includePast?: boolean };
        const includePast = Boolean(query.includePast && req.auth?.role === 'admin');
        const events = await eventsService.listUpcomingEvents(includePast);
        res.status(200).json({ events });
      } catch (err) {
        next(err);
      }
    },

    async search(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const query = (req.validatedQuery ?? {}) as EventSearchInput;
        const includePast = Boolean(query.includePast && req.auth?.role === 'admin');
        const events = await eventsService.searchEvents({ ...query, includePast });
        res.status(200).json({ events });
      } catch (err) {
        next(err);
      }
    },

    async update(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const event = await eventsService.updateEvent(String(req.params.id), req.body);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const id = String(req.params.id);
        await eventsService.deleteEvent(id);
        res.status(200).json({ deleted: true, id });
      } catch (err) {
        next(err);
      }
    },

    async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const event = await eventsService.addSeats(String(req.params.id), req.body.seats);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    }
  };
}
