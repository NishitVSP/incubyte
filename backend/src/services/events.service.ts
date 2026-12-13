import { createId } from '../db/ids';
import { isUniqueViolation } from '../db/errors';
import { assertValidSeatAddition, normalizeEventCode } from '../domain/event';
import { fromCents, toCents } from '../domain/money';
import { parseEventDateTime } from '../domain/time';
import { badRequest, conflict, notFound } from '../http/errors';
import { noopNotifier, type RealtimeNotifier } from '../realtime/notify';
import type { EventDto } from '../shared/api-types';
import { systemClock, type Clock } from './clock.service';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventTime: Date;
  ticketPriceCents: number;
  seatsAvailable: number;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventRecordInput {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventTime: Date;
  ticketPriceCents: number;
  seatsAvailable: number;
  createdBy: string | null;
}

export interface UpdateEventRecordPatch {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  eventTime?: Date;
  ticketPriceCents?: number;
  seatsAvailable?: number;
}

export interface EventSearchRepoFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: Date;
  to?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
  includePast?: boolean;
}

export interface EventRepository {
  create(input: CreateEventRecordInput): Promise<EventRecord>;
  findById(id: string): Promise<EventRecord | null>;
  findByCode(code: string): Promise<EventRecord | null>;
  listUpcoming(now: Date): Promise<EventRecord[]>;
  listAll(): Promise<EventRecord[]>;
  search(filters: EventSearchRepoFilters, now: Date): Promise<EventRecord[]>;
  update(id: string, patch: UpdateEventRecordPatch): Promise<EventRecord | null>;
  delete(id: string): Promise<boolean>;
  addSeats(id: string, seats: number): Promise<EventRecord | null>;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchInput {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

function toEventDto(record: EventRecord): EventDto {
  return {
    id: record.id,
    eventCode: record.eventCode,
    name: record.name,
    venue: record.venue,
    category: record.category,
    dateTime: record.eventTime.toISOString(),
    ticketPrice: fromCents(record.ticketPriceCents),
    seatsAvailable: record.seatsAvailable,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString()
  };
}

/**
 * Orchestrates event creation, querying, updates, seat replenishment, and deletion.
 */
export class EventsService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock = systemClock,
    private readonly notifier: RealtimeNotifier = noopNotifier
  ) {}

  async createEvent(input: CreateEventInput, actorUserId: string): Promise<EventDto> {
    const eventCode = normalizeEventCode(input.eventCode);
    if (!Number.isInteger(input.seatsAvailable) || input.seatsAvailable < 0) {
      throw badRequest(
        'Seats available must be a whole number of at least 0',
        'INVALID_SEAT_COUNT'
      );
    }

    const existing = await this.events.findByCode(eventCode);
    if (existing) {
      throw conflict(`Event code "${eventCode}" already exists`, 'DUPLICATE_EVENT_CODE');
    }

    try {
      const created = await this.events.create({
        id: createId(),
        eventCode,
        name: input.name.trim(),
        venue: input.venue.trim(),
        category: input.category.trim().toLowerCase(),
        eventTime: parseEventDateTime(input.dateTime),
        ticketPriceCents: toCents(input.ticketPrice),
        seatsAvailable: input.seatsAvailable,
        createdBy: actorUserId
      });
      const dto = toEventDto(created);
      this.notifier.eventCreated(dto);
      return dto;
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw conflict(`Event code "${eventCode}" already exists`, 'DUPLICATE_EVENT_CODE');
      }
      throw err;
    }
  }

  async listUpcomingEvents(includePast = false): Promise<EventDto[]> {
    const records = includePast
      ? await this.events.listAll()
      : await this.events.listUpcoming(this.clock.now());
    return records.map(toEventDto);
  }

  async searchEvents(filters: EventSearchInput): Promise<EventDto[]> {
    const from = filters.from ? parseEventDateTime(filters.from) : undefined;
    const to = filters.to ? parseEventDateTime(filters.to) : undefined;
    if (from && to && from.getTime() > to.getTime()) {
      throw badRequest('Search "from" date cannot be after "to" date', 'INVALID_DATE_RANGE');
    }

    const minPriceCents = filters.minPrice !== undefined ? toCents(filters.minPrice) : undefined;
    const maxPriceCents = filters.maxPrice !== undefined ? toCents(filters.maxPrice) : undefined;
    if (
      minPriceCents !== undefined &&
      maxPriceCents !== undefined &&
      minPriceCents > maxPriceCents
    ) {
      throw badRequest('minPrice cannot exceed maxPrice', 'INVALID_PRICE_RANGE');
    }

    const records = await this.events.search(
      {
        name: filters.name?.trim() || undefined,
        venue: filters.venue?.trim() || undefined,
        category: filters.category?.trim().toLowerCase() || undefined,
        from,
        to,
        minPriceCents,
        maxPriceCents,
        includePast: filters.includePast
      },
      this.clock.now()
    );
    return records.map(toEventDto);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
    const existing = await this.events.findById(id);
    if (!existing) {
      throw notFound('Event not found', 'EVENT_NOT_FOUND');
    }

    const patch: UpdateEventRecordPatch = {};
    if (input.eventCode !== undefined) {
      const normalized = normalizeEventCode(input.eventCode);
      const duplicate = await this.events.findByCode(normalized);
      if (duplicate && duplicate.id !== id) {
        throw conflict(`Event code "${normalized}" already exists`, 'DUPLICATE_EVENT_CODE');
      }
      patch.eventCode = normalized;
    }
    if (input.name !== undefined) patch.name = input.name.trim();
    if (input.venue !== undefined) patch.venue = input.venue.trim();
    if (input.category !== undefined) patch.category = input.category.trim().toLowerCase();
    if (input.dateTime !== undefined) patch.eventTime = parseEventDateTime(input.dateTime);
    if (input.ticketPrice !== undefined) patch.ticketPriceCents = toCents(input.ticketPrice);
    if (input.seatsAvailable !== undefined) {
      if (!Number.isInteger(input.seatsAvailable) || input.seatsAvailable < 0) {
        throw badRequest(
          'Seats available must be a whole number of at least 0',
          'INVALID_SEAT_COUNT'
        );
      }
      patch.seatsAvailable = input.seatsAvailable;
    }

    try {
      const updated = await this.events.update(id, patch);
      if (!updated) {
        throw notFound('Event not found', 'EVENT_NOT_FOUND');
      }
      const dto = toEventDto(updated);
      this.notifier.eventUpdated(dto);
      return dto;
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw conflict('Event code already exists', 'DUPLICATE_EVENT_CODE');
      }
      throw err;
    }
  }

  async deleteEvent(id: string): Promise<void> {
    const deleted = await this.events.delete(id);
    if (!deleted) {
      throw notFound('Event not found', 'EVENT_NOT_FOUND');
    }
    this.notifier.eventDeleted(id);
  }

  async addSeats(id: string, seats: number): Promise<EventDto> {
    const validSeats = assertValidSeatAddition(seats);
    const updated = await this.events.addSeats(id, validSeats);
    if (!updated) {
      throw notFound('Event not found', 'EVENT_NOT_FOUND');
    }
    const dto = toEventDto(updated);
    this.notifier.eventUpdated(dto);
    this.notifier.seatsChanged({ eventId: dto.id, seatsAvailable: dto.seatsAvailable });
    return dto;
  }
}
