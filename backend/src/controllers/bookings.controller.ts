import type { NextFunction, Request, Response } from 'express';
import { unauthorized } from '../http/errors';
import type { BookingsService } from '../services/bookings.service';

export function createBookingsController(bookingsService: BookingsService) {
  return {
    async book(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        if (!req.auth) throw unauthorized();
        const booking = await bookingsService.bookTickets(
          String(req.params.id),
          req.auth.userId,
          req.body.tickets
        );
        res.status(201).json({ booking });
      } catch (err) {
        next(err);
      }
    },

    async listMine(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        if (!req.auth) throw unauthorized();
        const bookings = await bookingsService.listMyBookings(req.auth.userId);
        res.status(200).json({ bookings });
      } catch (err) {
        next(err);
      }
    },

    async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        if (!req.auth) throw unauthorized();
        const booking = await bookingsService.cancelBooking(String(req.params.id), req.auth.userId);
        res.status(200).json({ booking });
      } catch (err) {
        next(err);
      }
    }
  };
}
