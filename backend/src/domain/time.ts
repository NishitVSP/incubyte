import { badRequest } from '../http/errors';

/**
 * Parses an ISO-8601 timestamp string or Date into a validated Date object.
 */
export function parseEventDateTime(input: string | Date): Date {
  const date = input instanceof Date ? new Date(input.getTime()) : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw badRequest('Invalid event date and time', 'INVALID_EVENT_TIME');
  }
  return date;
}

/**
 * Returns true once the event's scheduled start time has been reached or passed.
 */
export function hasEventStarted(eventTime: Date, now: Date = new Date()): boolean {
  return eventTime.getTime() <= now.getTime();
}
