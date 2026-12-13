import { assertCanBook, assertCanCancel } from '../../src/domain/booking';

describe('booking domain rules', () => {
  const now = new Date('2026-12-15T12:00:00.000Z');
  const futureEventTime = new Date('2026-12-20T19:00:00.000Z');
  const pastEventTime = new Date('2026-12-10T19:00:00.000Z');

  describe('assertCanBook', () => {
    it('computes total price in cents for a valid booking', () => {
      const result = assertCanBook({
        tickets: 2,
        seatsAvailable: 10,
        unitPriceCents: 1500,
        eventTime: futureEventTime,
        now
      });
      expect(result).toEqual({
        tickets: 2,
        unitPriceCents: 1500,
        totalPriceCents: 3000
      });
    });

    it('rejects ticket counts below 1 or non-integers', () => {
      expect(() =>
        assertCanBook({
          tickets: 0,
          seatsAvailable: 10,
          unitPriceCents: 1500,
          eventTime: futureEventTime,
          now
        })
      ).toThrow(/whole number/i);

      expect(() =>
        assertCanBook({
          tickets: 1.5,
          seatsAvailable: 10,
          unitPriceCents: 1500,
          eventTime: futureEventTime,
          now
        })
      ).toThrow(/whole number/i);
    });

    it('rejects bookings exceeding seats available', () => {
      expect(() =>
        assertCanBook({
          tickets: 5,
          seatsAvailable: 4,
          unitPriceCents: 1500,
          eventTime: futureEventTime,
          now
        })
      ).toThrow(/seats/i);
    });

    it('rejects bookings for past or already-started events', () => {
      expect(() =>
        assertCanBook({
          tickets: 1,
          seatsAvailable: 10,
          unitPriceCents: 1500,
          eventTime: pastEventTime,
          now
        })
      ).toThrow(/past|started/i);
    });
  });

  describe('assertCanCancel', () => {
    it('allows cancellation by the booking owner before event start when confirmed', () => {
      expect(() =>
        assertCanCancel({
          bookingUserId: 'user-1',
          actorUserId: 'user-1',
          status: 'confirmed',
          eventTime: futureEventTime,
          now
        })
      ).not.toThrow();
    });

    it('rejects cancellation by a different user', () => {
      expect(() =>
        assertCanCancel({
          bookingUserId: 'user-1',
          actorUserId: 'user-2',
          status: 'confirmed',
          eventTime: futureEventTime,
          now
        })
      ).toThrow(/owner|only the user/i);
    });

    it('rejects cancelling an already cancelled booking', () => {
      expect(() =>
        assertCanCancel({
          bookingUserId: 'user-1',
          actorUserId: 'user-1',
          status: 'cancelled',
          eventTime: futureEventTime,
          now
        })
      ).toThrow(/already cancelled/i);
    });

    it('rejects cancelling once the event has started', () => {
      expect(() =>
        assertCanCancel({
          bookingUserId: 'user-1',
          actorUserId: 'user-1',
          status: 'confirmed',
          eventTime: pastEventTime,
          now
        })
      ).toThrow(/started|past/i);
    });
  });
});
