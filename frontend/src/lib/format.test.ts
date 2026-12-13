import { formatPrice, getApiErrorMessage, isEventPast } from './format';

describe('format helpers', () => {
  it('formats currency with 2 decimal places', () => {
    expect(formatPrice(0)).toBe('$0.00');
    expect(formatPrice(49.5)).toBe('$49.50');
  });

  it('detects past event timestamps relative to reference time', () => {
    const now = Date.parse('2026-12-15T12:00:00.000Z');
    expect(isEventPast('2026-12-15T11:59:00.000Z', now)).toBe(true);
    expect(isEventPast('2026-12-15T12:01:00.000Z', now)).toBe(false);
  });

  it('extracts API error messages cleanly', () => {
    expect(getApiErrorMessage({ data: { error: { message: 'Sold out' } } })).toBe('Sold out');
    expect(getApiErrorMessage(new Error('Network down'))).toBe('Network down');
    expect(getApiErrorMessage(null, 'Fallback')).toBe('Fallback');
  });
});
