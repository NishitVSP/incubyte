import { createId } from '../db/ids';
import { fromCents } from '../domain/money';
import { badRequest, notFound } from '../http/errors';
import { noopNotifier, type RealtimeNotifier } from '../realtime/notify';
import type { BookingDto } from '../shared/api-types';
import type { BookingStatus } from '../shared/statuses';
import { systemClock, type Clock } from './clock.service';

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPriceCents: number;
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    eventTime: Date;
    seatsAvailable?: number;
  };
}

export interface BookTicketsRepoInput {
  bookingId: string;
  eventId: string;
  userId: string;
  tickets: number;
  now: Date;
}

export interface CancelBookingRepoInput {
  bookingId: string;
  actorUserId: string;
  now: Date;
}

export interface BookingRepository {
  bookTickets(input: BookTicketsRepoInput): Promise<BookingRecord | null>;
  listByUser(userId: string): Promise<BookingRecord[]>;
  cancelBooking(input: CancelBookingRepoInput): Promise<BookingRecord | null>;
}

function toBookingDto(record: BookingRecord): BookingDto {
  return {
    id: record.id,
    userId: record.userId,
    eventId: record.eventId,
    tickets: record.tickets,
    unitPrice: fromCents(record.unitPriceCents),
    totalPrice: fromCents(record.totalPriceCents),
    status: record.status,
    bookedAt: record.bookedAt.toISOString(),
    cancelledAt: record.cancelledAt ? record.cancelledAt.toISOString() : null,
    event: {
      id: record.event.id,
      eventCode: record.event.eventCode,
      name: record.event.name,
      venue: record.event.venue,
      category: record.event.category,
      dateTime: record.event.eventTime.toISOString()
    }
  };
}

/**
 * Coordinates transactional ticket booking, user booking history, and ticket cancellation.
 */
export class BookingsService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly clock: Clock = systemClock,
    private readonly notifier: RealtimeNotifier = noopNotifier
  ) {}

  async bookTickets(eventId: string, userId: string, tickets: number): Promise<BookingDto> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw badRequest(
        'Number of tickets must be a whole number of at least 1',
        'INVALID_TICKET_COUNT'
      );
    }

    const record = await this.bookings.bookTickets({
      bookingId: createId(),
      eventId,
      userId,
      tickets,
      now: this.clock.now()
    });
    if (!record) {
      throw notFound('Event not found', 'EVENT_NOT_FOUND');
    }
    const dto = toBookingDto(record);
    this.notifier.bookingChanged(dto);
    if (record.event.seatsAvailable !== undefined) {
      this.notifier.seatsChanged({
        eventId: record.eventId,
        seatsAvailable: record.event.seatsAvailable
      });
    }
    return dto;
  }

  async listMyBookings(userId: string): Promise<BookingDto[]> {
    const records = await this.bookings.listByUser(userId);
    return records.map(toBookingDto);
  }

  async cancelBooking(bookingId: string, actorUserId: string): Promise<BookingDto> {
    const record = await this.bookings.cancelBooking({
      bookingId,
      actorUserId,
      now: this.clock.now()
    });
    if (!record) {
      throw notFound('Booking not found', 'BOOKING_NOT_FOUND');
    }
    const dto = toBookingDto(record);
    this.notifier.bookingChanged(dto);
    if (record.event.seatsAvailable !== undefined) {
      this.notifier.seatsChanged({
        eventId: record.eventId,
        seatsAvailable: record.event.seatsAvailable
      });
    }
    return dto;
  }
}
