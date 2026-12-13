import { badRequest } from '../http/errors';

/**
 * Converts a decimal currency amount into integer minor units (cents).
 */
export function toCents(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) {
    throw badRequest('Ticket price must be a non-negative finite number', 'INVALID_PRICE');
  }
  const scaled = amount * 100;
  const rounded = Math.round(scaled);
  if (Math.abs(scaled - rounded) > 1e-6) {
    throw badRequest('Ticket price cannot have more than 2 decimal places', 'INVALID_PRICE');
  }
  return rounded;
}

/**
 * Converts integer cents back into a decimal currency number rounded to 2 decimal places.
 */
export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

/**
 * Multiplies a unit price in cents by a validated whole-number ticket count.
 */
export function calculateTotalCents(unitPriceCents: number, tickets: number): number {
  if (!Number.isInteger(unitPriceCents) || unitPriceCents < 0) {
    throw badRequest('Unit price must be a non-negative integer in cents', 'INVALID_PRICE');
  }
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw badRequest('Ticket count must be a whole number of at least 1', 'INVALID_TICKET_COUNT');
  }
  return unitPriceCents * tickets;
}
