import {
  EventsService,
  type EventRecord,
  type EventRepository
} from '../../src/services/events.service';
import type { Clock } from '../../src/services/clock.service';

function createFakeEventRepo(): EventRepository {
  const events: EventRecord[] = [];
  return {
    async create(input) {
      if (events.some((e) => e.eventCode.toLowerCase() === input.eventCode.toLowerCase())) {
        const err = new Error('duplicate event code') as Error & { code: string };
        err.code = '23505';
        throw err;
      }
      const record: EventRecord = {
        ...input,
        createdAt: new Date('2026-12-13T09:00:00.000Z'),
        updatedAt: new Date('2026-12-13T09:00:00.000Z')
      };
      events.push(record);
      return record;
    },
    async findById(id) {
      return events.find((e) => e.id === id) ?? null;
    },
    async findByCode(code) {
      return events.find((e) => e.eventCode.toLowerCase() === code.toLowerCase()) ?? null;
    },
    async listUpcoming(now) {
      return events
        .filter((e) => e.eventTime.getTime() > now.getTime())
        .sort((a, b) => a.eventTime.getTime() - b.eventTime.getTime());
    },
    async listAll() {
      return [...events].sort((a, b) => a.eventTime.getTime() - b.eventTime.getTime());
    },
    async search(filters, now) {
      return events.filter((e) => {
        if (!filters.includePast && e.eventTime.getTime() <= now.getTime()) return false;
        if (filters.name && !e.name.toLowerCase().includes(filters.name.toLowerCase()))
          return false;
        if (filters.venue && !e.venue.toLowerCase().includes(filters.venue.toLowerCase()))
          return false;
        if (filters.category && e.category.toLowerCase() !== filters.category.toLowerCase())
          return false;
        if (filters.from && e.eventTime < filters.from) return false;
        if (filters.to && e.eventTime > filters.to) return false;
        if (filters.minPriceCents !== undefined && e.ticketPriceCents < filters.minPriceCents)
          return false;
        if (filters.maxPriceCents !== undefined && e.ticketPriceCents > filters.maxPriceCents)
          return false;
        return true;
      });
    },
    async update(id, patch) {
      const idx = events.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      const existing = events[idx]!;
      const updated: EventRecord = {
        ...existing,
        ...patch,
        updatedAt: new Date('2026-12-13T10:00:00.000Z')
      };
      events[idx] = updated;
      return updated;
    },
    async delete(id) {
      const idx = events.findIndex((e) => e.id === id);
      if (idx === -1) return false;
      events.splice(idx, 1);
      return true;
    },
    async addSeats(id, seats) {
      const idx = events.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      const existing = events[idx]!;
      const updated: EventRecord = {
        ...existing,
        seatsAvailable: existing.seatsAvailable + seats,
        updatedAt: new Date('2026-12-13T10:00:00.000Z')
      };
      events[idx] = updated;
      return updated;
    }
  };
}

describe('EventsService', () => {
  const fixedClock: Clock = { now: () => new Date('2026-12-15T12:00:00.000Z') };

  it('creates an event with normalized code and rejects duplicate event codes', async () => {
    const service = new EventsService(createFakeEventRepo(), fixedClock);
    const created = await service.createEvent(
      {
        eventCode: ' evt-101 ',
        name: 'Incubyte Conf',
        venue: 'Ahmedabad Hall',
        category: 'conference',
        dateTime: '2026-12-20T18:00:00.000Z',
        ticketPrice: 49.99,
        seatsAvailable: 100
      },
      'admin-1'
    );

    expect(created.eventCode).toBe('EVT-101');
    expect(created.ticketPrice).toBe(49.99);

    await expect(
      service.createEvent(
        {
          eventCode: 'EVT-101',
          name: 'Duplicate Conf',
          venue: 'Pune Hall',
          category: 'conference',
          dateTime: '2026-12-22T18:00:00.000Z',
          ticketPrice: 25,
          seatsAvailable: 50
        },
        'admin-1'
      )
    ).rejects.toMatchObject({ statusCode: 409, code: 'DUPLICATE_EVENT_CODE' });
  });

  it('lists only upcoming events and supports multi-criteria search', async () => {
    const service = new EventsService(createFakeEventRepo(), fixedClock);
    await service.createEvent(
      {
        eventCode: 'PAST-1',
        name: 'Past Show',
        venue: 'Old Theatre',
        category: 'theatre',
        dateTime: '2026-12-10T18:00:00.000Z',
        ticketPrice: 20,
        seatsAvailable: 10
      },
      'admin-1'
    );
    await service.createEvent(
      {
        eventCode: 'FUT-1',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: '2026-12-25T20:00:00.000Z',
        ticketPrice: 75,
        seatsAvailable: 80
      },
      'admin-1'
    );

    const upcoming = await service.listUpcomingEvents();
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0]?.eventCode).toBe('FUT-1');

    const matches = await service.searchEvents({
      category: 'concert',
      minPrice: 50,
      maxPrice: 100
    });
    expect(matches).toHaveLength(1);
    expect(matches[0]?.name).toBe('Jazz Night');
  });

  it('adds seats to an existing event and rejects invalid seat counts', async () => {
    const service = new EventsService(createFakeEventRepo(), fixedClock);
    const created = await service.createEvent(
      {
        eventCode: 'EVT-202',
        name: 'Rock Live',
        venue: 'Stadium',
        category: 'concert',
        dateTime: '2026-12-28T20:00:00.000Z',
        ticketPrice: 99,
        seatsAvailable: 10
      },
      'admin-1'
    );

    const updated = await service.addSeats(created.id, 50);
    expect(updated.seatsAvailable).toBe(60);

    await expect(service.addSeats(created.id, 0)).rejects.toMatchObject({ statusCode: 400 });
  });
});
