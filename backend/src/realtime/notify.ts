import type { BookingDto, EventDto } from '../shared/api-types';

export interface SeatsChangedPayload {
  eventId: string;
  seatsAvailable: number;
}

/**
 * Outbound real-time event publisher decoupled from Socket.IO transport.
 */
export interface RealtimeNotifier {
  eventCreated(event: EventDto): void;
  eventUpdated(event: EventDto): void;
  eventDeleted(eventId: string): void;
  seatsChanged(payload: SeatsChangedPayload): void;
  bookingChanged(booking: BookingDto): void;
}

export const noopNotifier: RealtimeNotifier = {
  eventCreated: () => undefined,
  eventUpdated: () => undefined,
  eventDeleted: () => undefined,
  seatsChanged: () => undefined,
  bookingChanged: () => undefined
};
