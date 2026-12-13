import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(64),
  name: z.string().trim().min(2, 'Event name is required').max(200),
  venue: z.string().trim().min(2, 'Venue is required').max(200),
  category: z.string().trim().min(2, 'Category is required').max(64),
  dateTime: z.string().min(1, 'Event date and time is required'),
  ticketPrice: z.number().finite().min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z.number().int().min(0, 'Seats available cannot be negative')
});

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(1).max(64).optional(),
    name: z.string().trim().min(2).max(200).optional(),
    venue: z.string().trim().min(2).max(200).optional(),
    category: z.string().trim().min(2).max(64).optional(),
    dateTime: z.string().min(1).optional(),
    ticketPrice: z.number().finite().min(0).optional(),
    seatsAvailable: z.number().int().min(0).optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update'
  });

export const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number').min(1, 'Seats must be at least 1')
});

export const searchEventsQuerySchema = z.object({
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
  minPrice: z.coerce.number().finite().min(0).optional(),
  maxPrice: z.coerce.number().finite().min(0).optional(),
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true')
});

export const listEventsQuerySchema = z.object({
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true')
});
