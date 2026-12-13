import { badRequest } from '../http/errors';

/**
 * Normalizes event codes by trimming surrounding whitespace and uppercasing.
 */
export function normalizeEventCode(rawCode: string): string {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    throw badRequest('Event code cannot be empty', 'INVALID_EVENT_CODE');
  }
  return normalized;
}

/**
 * Validates that an admin seat addition is a whole number of at least 1.
 */
export function assertValidSeatAddition(seats: number): number {
  if (!Number.isInteger(seats) || seats < 1) {
    throw badRequest('Seats to add must be a whole number of at least 1', 'INVALID_SEAT_COUNT');
  }
  return seats;
}
