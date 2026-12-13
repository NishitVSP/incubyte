import {
  BookingsService,
  type BookingRecord,
  type BookingRepository
} from '../../src/services/bookings.service';
import type { EventRecord } from '../../src/services/events.service';
import type { Clock } from '../../src/services/clock.service';
import { assertCanBook, assertCanCancel } from '../../src/domain/booking';

function createFakeBookingRepo(seedEvents: EventRecord[]): {
  repo: BookingRepository;
  events: EventRecord[];
  bookings: BookingRecord[];
} {
  const events = seedEvents.map((e) => ({ ...e }));
  const bookings: BookingRecord[] = [];

  const repo: BookingRepository = {
    async bookTickets({ bookingId, eventId, userId, tickets, now }) {
      const event = events.find((e) => e.id === eventId);
      if (!event) return null;

      const quote = assertCanBook({
        tickets,
        seatsAvailable: event.seatsAvailable,
        unitPriceCents: event.ticketPriceCents,
        eventTime: event.eventTime,
        now
      });

      event.seatsAvailable -= quote.tickets;
      const booking: BookingRecord = {
        id: bookingId,
        userId,
        eventId,
        tickets: quote.tickets,
        unitPriceCents: quote.unitPriceCents,
        totalPriceCents: quote.totalPriceCents,
        status: 'confirmed',
        bookedAt: now,
        cancelledAt: null,
        event: {
          id: event.id,
          eventCode: event.eventCode,
          name: event.name,
          venue: event.venue,
          category: event.category,
          eventTime: event.eventTime
        }
      };
      bookings.push(booking);
      return booking;
    },

    async listByUser(userId) {
      return bookings
        .filter((b) => b.userId === userId)
        .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());
    },

    async cancelBooking({ bookingId, actorUserId, now }) {
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) return null;
      const event = events.find((e) => e.id === booking.eventId)!;

      assertCanCancel({
        bookingUserId: booking.userId,
        actorUserId,
        status: booking.status,
        eventTime: event.eventTime,
        now
      });

      booking.status = 'cancelled';
      booking.cancelledAt = now;
      event.seatsAvailable += booking.tickets;
      return { ...booking };
    }
  };

  return { repo, events, bookings };
}

describe('BookingsService', () => {
  const now = new Date('2026-12-15T12:00:00.000Z');
  const clock: Clock = { now: () => now };

  const baseEvent: EventRecord = {
    id: '11111111-1111-4111-8111-111111111111',
    eventCode: 'EVT-500',
    name: 'Symphony Night',
    venue: 'Grand Hall',
    category: 'concert',
    eventTime: new Date('2026-12-25T19:00:00.000Z'),
    ticketPriceCents: 2550,
    seatsAvailable: 10,
    createdBy: 'admin-1',
    createdAt: now,
    updatedAt: now
  };

  it('books tickets, deducts seats, and snapshots total price', async () => {
    const { repo, events } = createFakeBookingRepo([baseEvent]);
    const service = new BookingsService(repo, clock);

    const booking = await service.bookTickets(baseEvent.id, 'user-1', 3);
    expect(booking.tickets).toBe(3);
    expect(booking.unitPrice).toBe(25.5);
    expect(booking.totalPrice).toBe(76.5);
    expect(booking.status).toBe('confirmed');
    expect(events[0]?.seatsAvailable).toBe(7);
  });

  it('cancels a booking and restores seats, rejecting duplicate cancellations', async () => {
    const { repo, events } = createFakeBookingRepo([baseEvent]);
    const service = new BookingsService(repo, clock);

    const booking = await service.bookTickets(baseEvent.id, 'user-1', 4);
    expect(events[0]?.seatsAvailable).toBe(6);

    const cancelled = await service.cancelBooking(booking.id, 'user-1');
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.cancelledAt).toBe(now.toISOString());
    expect(events[0]?.seatsAvailable).toBe(10);

    await expect(service.cancelBooking(booking.id, 'user-1')).rejects.toMatchObject({
      statusCode: 409,
      code: 'ALREADY_CANCELLED'
    });
  });

  it('throws 404 when booking an unknown event', async () => {
    const { repo } = createFakeBookingRepo([baseEvent]);
    const service = new BookingsService(repo, clock);

    await expect(service.bookTickets('missing-id', 'user-1', 1)).rejects.toMatchObject({
      statusCode: 404
    });
  });
});
