import { calculateTotalCents, fromCents, toCents } from '../../src/domain/money';

describe('money domain helpers', () => {
  it('converts decimal ticket prices to integer cents without floating point drift', () => {
    expect(toCents(0)).toBe(0);
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(499.5)).toBe(49950);
  });

  it('converts integer cents back to decimal numbers', () => {
    expect(fromCents(1999)).toBe(19.99);
    expect(fromCents(5997)).toBe(59.97);
  });

  it('calculates total price accurately for multiple tickets', () => {
    const unitCents = toCents(19.99);
    const totalCents = calculateTotalCents(unitCents, 3);
    expect(totalCents).toBe(5997);
    expect(fromCents(totalCents)).toBe(59.97);
  });

  it('rejects negative prices, non-finite numbers, or sub-cent precision', () => {
    expect(() => toCents(-1)).toThrow();
    expect(() => toCents(Number.NaN)).toThrow();
    expect(() => toCents(12.345)).toThrow();
  });
});
