import { assertValidSeatAddition, normalizeEventCode } from '../../src/domain/event';

describe('event domain rules', () => {
  it('normalizes event codes by trimming and uppercasing', () => {
    expect(normalizeEventCode('  evt-2026-01 ')).toBe('EVT-2026-01');
  });

  it('rejects empty event codes', () => {
    expect(() => normalizeEventCode('   ')).toThrow();
  });

  it('accepts positive whole numbers for seat additions', () => {
    expect(assertValidSeatAddition(50)).toBe(50);
  });

  it('rejects zero, negative, or fractional seat additions', () => {
    expect(() => assertValidSeatAddition(0)).toThrow();
    expect(() => assertValidSeatAddition(-10)).toThrow();
    expect(() => assertValidSeatAddition(4.5)).toThrow();
  });
});
