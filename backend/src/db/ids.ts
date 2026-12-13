import { randomUUID } from 'node:crypto';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Generates a new RFC 4122 v4 UUID.
 */
export function createId(): string {
  return randomUUID();
}

/**
 * Checks whether a string is a valid UUID.
 */
export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}
