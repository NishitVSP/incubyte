import { assertCanBook, assertCanCancel } from '../../src/domain/booking';
import type { UserRecord, UserRepository } from '../../src/services/auth.service';
import type { BookingRecord, BookingRepository } from '../../src/services/bookings.service';
import type { Clock } from '../../src/services/clock.service';
import type { EventRecord, EventRepository } from '../../src/services/events.service';

export interface InMemoryStore {
  users: UserRecord[];
  events: EventRecord[];
  bookings: BookingRecord[];
  userRepo: UserRepository;
  eventRepo: EventRepository;
  bookingRepo: BookingRepository;
  clock: Clock;
}

/**
 * Builds an in-memory repository suite for fast HTTP contract tests without PostgreSQL.
 */
export function createInMemoryStore(
  now: Date = new Date('2026-12-15T12:00:00.000Z')
): InMemoryStore {
  const users: UserRecord[] = [];
  const events: EventRecord[] = [];
  const bookings: BookingRecord[] = [];

  const userRepo: UserRepository = {
    async findByEmail(email) {
      return users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
    },
    async findById(id) {
      return users.find((u) => u.id === id) ?? null;
    },
    async create(input) {
      const record: UserRecord = { ...input, createdAt: now };
      users.push(record);
      return record;
    }
  };

  const eventRepo: EventRepository = {
    async create(input) {
      const record: EventRecord = { ...input, createdAt: now, updatedAt: now };
      events.push(record);
      return record;
    },
    async findById(id) {
      return events.find((e) => e.id === id) ?? null;
    },
    async findByCode(code) {
      return events.find((e) => e.eventCode.toLowerCase() === code.toLowerCase()) ?? null;
    },
    async listUpcoming(currentNow) {
      return events
        .filter((e) => e.eventTime.getTime() > currentNow.getTime())
        .sort((a, b) => a.eventTime.getTime() - b.eventTime.getTime());
    },
    async listAll() {
      return [...events].sort((a, b) => a.eventTime.getTime() - b.eventTime.getTime());
    },
    async search(filters, currentNow) {
      return events
        .filter((e) => {
          if (!filters.includePast && e.eventTime.getTime() <= currentNow.getTime()) return false;
          if (filters.name && !e.name.toLowerCase().includes(filters.name.toLowerCase()))
            return false;
          if (filters.venue && !e.venue.toLowerCase().includes(filters.venue.toLowerCase()))
            return false;
          if (filters.category && e.category.toLowerCase() !== filters.category.toLowerCase())
            return false;
          if (filters.from && e.eventTime < filters.from) return false;
          if (filters.to && e.eventTime > filters.to) return false;
          if (filters.minPriceCents !== undefined && e.ticketPriceCents < filters.minPriceCents)
            return false;
          if (filters.maxPriceCents !== undefined && e.ticketPriceCents > filters.maxPriceCents)
            return false;
          return true;
        })
        .sort((a, b) => a.eventTime.getTime() - b.eventTime.getTime());
    },
    async update(id, patch) {
      const idx = events.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      const updated: EventRecord = { ...events[idx]!, ...patch, updatedAt: now };
      events[idx] = updated;
      return updated;
    },
    async delete(id) {
      const idx = events.findIndex((e) => e.id === id);
      if (idx === -1) return false;
      events.splice(idx, 1);
      return true;
    },
    async addSeats(id, seats) {
      const idx = events.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      const updated: EventRecord = {
        ...events[idx]!,
        seatsAvailable: events[idx]!.seatsAvailable + seats,
        updatedAt: now
      };
      events[idx] = updated;
      return updated;
    }
  };

  const bookingRepo: BookingRepository = {
    async bookTickets({ bookingId, eventId, userId, tickets, now: bookNow }) {
      const event = events.find((e) => e.id === eventId);
      if (!event) return null;
      const quote = assertCanBook({
        tickets,
        seatsAvailable: event.seatsAvailable,
        unitPriceCents: event.ticketPriceCents,
        eventTime: event.eventTime,
        now: bookNow
      });
      event.seatsAvailable -= quote.tickets;
      const record: BookingRecord = {
        id: bookingId,
        userId,
        eventId,
        tickets: quote.tickets,
        unitPriceCents: quote.unitPriceCents,
        totalPriceCents: quote.totalPriceCents,
        status: 'confirmed',
        bookedAt: bookNow,
        cancelledAt: null,
        event: {
          id: event.id,
          eventCode: event.eventCode,
          name: event.name,
          venue: event.venue,
          category: event.category,
          eventTime: event.eventTime,
          seatsAvailable: event.seatsAvailable
        }
      };
      bookings.push(record);
      return record;
    },
    async listByUser(userId) {
      return bookings
        .filter((b) => b.userId === userId)
        .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());
    },
    async cancelBooking({ bookingId, actorUserId, now: cancelNow }) {
      const booking = bookings.find((b) => b.id === bookingId);
      if (!booking) return null;
      const event = events.find((e) => e.id === booking.eventId)!;
      assertCanCancel({
        bookingUserId: booking.userId,
        actorUserId,
        status: booking.status,
        eventTime: event.eventTime,
        now: cancelNow
      });
      booking.status = 'cancelled';
      booking.cancelledAt = cancelNow;
      event.seatsAvailable += booking.tickets;
      return {
        ...booking,
        event: {
          ...booking.event,
          seatsAvailable: event.seatsAvailable
        }
      };
    }
  };

  return {
    users,
    events,
    bookings,
    userRepo,
    eventRepo,
    bookingRepo,
    clock: { now: () => now }
  };
}
