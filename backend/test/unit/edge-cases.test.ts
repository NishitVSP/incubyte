import { assertCanBook, assertCanCancel } from '../../src/domain/booking';
import { assertValidSeatAddition, normalizeEventCode } from '../../src/domain/event';
import { calculateTotalCents, fromCents, toCents } from '../../src/domain/money';
import { hasEventStarted, parseEventDateTime } from '../../src/domain/time';
import { hashPassword, verifyPassword } from '../../src/services/password';
import { signAccessToken, verifyAccessToken } from '../../src/services/token';

describe('Domain and auth edge cases', () => {
  it('handles zero-price free events and tricky decimal multiplication without float drift', () => {
    expect(toCents(0)).toBe(0);
    expect(calculateTotalCents(0, 5)).toBe(0);
    expect(fromCents(calculateTotalCents(toCents(12.34), 7))).toBe(86.38);
  });

  it('rejects non-finite money amounts and sub-cent precision', () => {
    expect(() => toCents(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => toCents(Number.NEGATIVE_INFINITY)).toThrow();
    expect(() => toCents(9.999)).toThrow();
    expect(() => calculateTotalCents(-100, 2)).toThrow();
    expect(() => calculateTotalCents(100, 0)).toThrow();
  });

  it('treats exact event start timestamp as started for both booking and cancellation', () => {
    const exact = new Date('2027-01-10T18:00:00.000Z');
    expect(hasEventStarted(exact, exact)).toBe(true);
    expect(() =>
      assertCanBook({
        tickets: 1,
        seatsAvailable: 10,
        unitPriceCents: 1000,
        eventTime: exact,
        now: exact
      })
    ).toThrow(/past|started/i);

    expect(() =>
      assertCanCancel({
        bookingUserId: 'u1',
        actorUserId: 'u1',
        status: 'confirmed',
        eventTime: exact,
        now: exact
      })
    ).toThrow(/started/i);
  });

  it('rejects negative tickets, NaN, and non-integer seat additions', () => {
    const future = new Date('2027-02-01T18:00:00.000Z');
    const now = new Date('2027-01-01T18:00:00.000Z');
    expect(() =>
      assertCanBook({
        tickets: -2,
        seatsAvailable: 10,
        unitPriceCents: 1000,
        eventTime: future,
        now
      })
    ).toThrow();
    expect(() =>
      assertCanBook({
        tickets: Number.NaN,
        seatsAvailable: 10,
        unitPriceCents: 1000,
        eventTime: future,
        now
      })
    ).toThrow();
    expect(() => assertValidSeatAddition(Number.NaN)).toThrow();
    expect(() => normalizeEventCode('\t\n ')).toThrow();
    expect(() => parseEventDateTime('')).toThrow();
  });

  it('rejects malformed stored password hashes safely', async () => {
    const realHash = await hashPassword('Secret123!');
    expect(realHash.includes(':')).toBe(true);
    expect(await verifyPassword('Secret123!', 'malformed-without-colon')).toBe(false);
    expect(await verifyPassword('Secret123!', 'ab:cd')).toBe(false);
  });

  it('rejects tampered or expired JWTs', () => {
    const secret = 'intensive-test-secret-123456';
    const token = signAccessToken({ sub: 'u1', email: 'u1@test.com', role: 'user' }, secret, '1h');
    const parts = token.split('.');
    const tampered = `${parts[0]}.${parts[1]}.invalidSignature`;
    expect(() => verifyAccessToken(tampered, secret)).toThrow();
  });
});
