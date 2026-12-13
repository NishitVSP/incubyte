import { createId, isValidUuid } from '../../src/db/ids';

describe('ids', () => {
  it('generates valid v4 UUIDs', () => {
    const first = createId();
    const second = createId();
    expect(isValidUuid(first)).toBe(true);
    expect(isValidUuid(second)).toBe(true);
    expect(first).not.toBe(second);
  });

  it('rejects non-UUID values', () => {
    expect(isValidUuid('not-a-uuid')).toBe(false);
    expect(isValidUuid('12345')).toBe(false);
  });
});
