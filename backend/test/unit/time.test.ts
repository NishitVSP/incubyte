import { hasEventStarted, parseEventDateTime } from '../../src/domain/time';

describe('time domain helpers', () => {
  it('parses valid ISO date-time strings into Date instances', () => {
    const parsed = parseEventDateTime('2027-06-15T18:30:00.000Z');
    expect(parsed.toISOString()).toBe('2027-06-15T18:30:00.000Z');
  });

  it('throws on invalid date strings', () => {
    expect(() => parseEventDateTime('not-a-date')).toThrow();
  });

  it('detects whether an event has already started or passed', () => {
    const now = new Date('2026-12-15T10:00:00.000Z');
    expect(hasEventStarted(new Date('2026-12-15T09:59:59.000Z'), now)).toBe(true);
    expect(hasEventStarted(new Date('2026-12-15T10:00:00.000Z'), now)).toBe(true);
    expect(hasEventStarted(new Date('2026-12-15T10:00:01.000Z'), now)).toBe(false);
  });
});
