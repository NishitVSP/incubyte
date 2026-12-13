import type { Pool } from 'pg';
import { isValidUuid } from '../db/ids';
import { withTransaction } from '../db/tx';
import { assertCanBook, assertCanCancel } from '../domain/booking';
import type {
  BookingRecord,
  BookingRepository,
  BookTicketsRepoInput,
  CancelBookingRepoInput
} from '../services/bookings.service';
import type { BookingStatus } from '../shared/statuses';

interface LockedEventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_time: Date | string;
  ticket_price_cents: number;
  seats_available: number;
}

interface BookingJoinRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  unit_price_cents: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: Date | string;
  cancelled_at: Date | string | null;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_time: Date | string;
  event_seats_available?: number;
}

function mapJoinRow(row: BookingJoinRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: Number(row.tickets),
    unitPriceCents: Number(row.unit_price_cents),
    totalPriceCents: Number(row.total_price_cents),
    status: row.status,
    bookedAt: new Date(row.booked_at),
    cancelledAt: row.cancelled_at ? new Date(row.cancelled_at) : null,
    event: {
      id: row.event_id,
      eventCode: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      eventTime: new Date(row.event_time),
      ...(row.event_seats_available !== undefined
        ? { seatsAvailable: Number(row.event_seats_available) }
        : {})
    }
  };
}

/**
 * PostgreSQL-backed booking repository using row-level locks (`FOR UPDATE`) inside transactions.
 */
export class PgBookingRepository implements BookingRepository {
  constructor(private readonly pool: Pool) {}

  async bookTickets(input: BookTicketsRepoInput): Promise<BookingRecord | null> {
    if (!isValidUuid(input.eventId) || !isValidUuid(input.userId)) {
      return null;
    }

    return withTransaction(async (client) => {
      const eventRes = await client.query<LockedEventRow>(
        `SELECT id, event_code, name, venue, category, event_time, ticket_price_cents, seats_available
         FROM events
         WHERE id = $1
         FOR UPDATE`,
        [input.eventId]
      );
      const event = eventRes.rows[0];
      if (!event) {
        return null;
      }

      const eventTime = new Date(event.event_time);
      const quote = assertCanBook({
        tickets: input.tickets,
        seatsAvailable: Number(event.seats_available),
        unitPriceCents: Number(event.ticket_price_cents),
        eventTime,
        now: input.now
      });

      const updatedEventRes = await client.query<{ seats_available: number }>(
        `UPDATE events
         SET seats_available = seats_available - $2, updated_at = NOW()
         WHERE id = $1
         RETURNING seats_available`,
        [event.id, quote.tickets]
      );
      const remainingSeats = Number(updatedEventRes.rows[0]!.seats_available);

      const bookingRes = await client.query<{
        id: string;
        user_id: string;
        event_id: string;
        tickets: number;
        unit_price_cents: number;
        total_price_cents: number;
        status: BookingStatus;
        booked_at: Date | string;
        cancelled_at: Date | string | null;
      }>(
        `INSERT INTO bookings (
           id, user_id, event_id, tickets, unit_price_cents, total_price_cents, status, booked_at
         ) VALUES ($1, $2, $3, $4, $5, $6, 'confirmed', $7)
         RETURNING id, user_id, event_id, tickets, unit_price_cents, total_price_cents, status, booked_at, cancelled_at`,
        [
          input.bookingId,
          input.userId,
          event.id,
          quote.tickets,
          quote.unitPriceCents,
          quote.totalPriceCents,
          input.now
        ]
      );
      const booking = bookingRes.rows[0]!;

      return {
        id: booking.id,
        userId: booking.user_id,
        eventId: booking.event_id,
        tickets: Number(booking.tickets),
        unitPriceCents: Number(booking.unit_price_cents),
        totalPriceCents: Number(booking.total_price_cents),
        status: booking.status,
        bookedAt: new Date(booking.booked_at),
        cancelledAt: null,
        event: {
          id: event.id,
          eventCode: event.event_code,
          name: event.name,
          venue: event.venue,
          category: event.category,
          eventTime,
          seatsAvailable: remainingSeats
        }
      };
    }, this.pool);
  }

  async listByUser(userId: string): Promise<BookingRecord[]> {
    if (!isValidUuid(userId)) {
      return [];
    }
    const result = await this.pool.query<BookingJoinRow>(
      `SELECT
         b.id, b.user_id, b.event_id, b.tickets, b.unit_price_cents, b.total_price_cents,
         b.status, b.booked_at, b.cancelled_at,
         e.event_code, e.name AS event_name, e.venue AS event_venue,
         e.category AS event_category, e.event_time
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.user_id = $1
       ORDER BY b.booked_at DESC`,
      [userId]
    );
    return result.rows.map(mapJoinRow);
  }

  async cancelBooking(input: CancelBookingRepoInput): Promise<BookingRecord | null> {
    if (!isValidUuid(input.bookingId)) {
      return null;
    }

    return withTransaction(async (client) => {
      const result = await client.query<BookingJoinRow>(
        `SELECT
           b.id, b.user_id, b.event_id, b.tickets, b.unit_price_cents, b.total_price_cents,
           b.status, b.booked_at, b.cancelled_at,
           e.event_code, e.name AS event_name, e.venue AS event_venue,
           e.category AS event_category, e.event_time
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         WHERE b.id = $1
         FOR UPDATE OF b, e`,
        [input.bookingId]
      );
      const row = result.rows[0];
      if (!row) {
        return null;
      }

      assertCanCancel({
        bookingUserId: row.user_id,
        actorUserId: input.actorUserId,
        status: row.status,
        eventTime: new Date(row.event_time),
        now: input.now
      });

      await client.query(
        `UPDATE bookings SET status = 'cancelled', cancelled_at = $2 WHERE id = $1`,
        [row.id, input.now]
      );

      const updatedEventRes = await client.query<{ seats_available: number }>(
        `UPDATE events SET seats_available = seats_available + $2, updated_at = NOW() WHERE id = $1 RETURNING seats_available`,
        [row.event_id, Number(row.tickets)]
      );
      const restoredSeats = Number(updatedEventRes.rows[0]!.seats_available);

      return mapJoinRow({
        ...row,
        status: 'cancelled',
        cancelled_at: input.now,
        event_seats_available: restoredSeats
      });
    }, this.pool);
  }
}
