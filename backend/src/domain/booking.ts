import { badRequest, conflict, forbidden } from '../http/errors';
import type { BookingStatus } from '../shared/statuses';
import { calculateTotalCents } from './money';
import { hasEventStarted } from './time';

export interface CanBookInput {
  tickets: number;
  seatsAvailable: number;
  unitPriceCents: number;
  eventTime: Date;
  now?: Date;
}

export interface ValidatedBookingQuote {
  tickets: number;
  unitPriceCents: number;
  totalPriceCents: number;
}

/**
 * Enforces all domain invariants for creating a booking and computes the snapshot total.
 */
export function assertCanBook(input: CanBookInput): ValidatedBookingQuote {
  const { tickets, seatsAvailable, unitPriceCents, eventTime, now = new Date() } = input;

  if (!Number.isInteger(tickets) || tickets < 1) {
    throw badRequest(
      'Number of tickets must be a whole number of at least 1',
      'INVALID_TICKET_COUNT'
    );
  }

  if (hasEventStarted(eventTime, now)) {
    throw conflict(
      'Cannot book tickets for an event that has already started or passed',
      'EVENT_PAST'
    );
  }

  if (tickets > seatsAvailable) {
    throw conflict(
      `Not enough seats available (requested ${tickets}, available ${seatsAvailable})`,
      'INSUFFICIENT_SEATS'
    );
  }

  return {
    tickets,
    unitPriceCents,
    totalPriceCents: calculateTotalCents(unitPriceCents, tickets)
  };
}

export interface CanCancelInput {
  bookingUserId: string;
  actorUserId: string;
  status: BookingStatus;
  eventTime: Date;
  now?: Date;
}

/**
 * Enforces ownership, single-cancellation, and pre-event timing rules for cancelling a booking.
 */
export function assertCanCancel(input: CanCancelInput): void {
  const { bookingUserId, actorUserId, status, eventTime, now = new Date() } = input;

  if (bookingUserId !== actorUserId) {
    throw forbidden('Only the user who made this booking can cancel it', 'NOT_BOOKING_OWNER');
  }

  if (status === 'cancelled') {
    throw conflict('Booking is already cancelled', 'ALREADY_CANCELLED');
  }

  if (hasEventStarted(eventTime, now)) {
    throw conflict('Cannot cancel a booking after the event has started', 'EVENT_ALREADY_STARTED');
  }
}
