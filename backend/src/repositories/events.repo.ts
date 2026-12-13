import { isValidUuid } from '../db/ids';
import type { DbClient } from '../db/pool';
import type {
  CreateEventRecordInput,
  EventRecord,
  EventRepository,
  EventSearchRepoFilters,
  UpdateEventRecordPatch
} from '../services/events.service';

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_time: Date | string;
  ticket_price_cents: number;
  seats_available: number;
  created_by: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

const EVENT_COLUMNS = `
  id, event_code, name, venue, category, event_time,
  ticket_price_cents, seats_available, created_by, created_at, updated_at
`;

function mapRow(row: EventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    eventTime: new Date(row.event_time),
    ticketPriceCents: Number(row.ticket_price_cents),
    seatsAvailable: Number(row.seats_available),
    createdBy: row.created_by,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at)
  };
}

/**
 * PostgreSQL-backed event repository.
 */
export class PgEventRepository implements EventRepository {
  constructor(private readonly db: DbClient) {}

  async create(input: CreateEventRecordInput): Promise<EventRecord> {
    const result = await this.db.query<EventRow>(
      `INSERT INTO events (
        id, event_code, name, venue, category, event_time,
        ticket_price_cents, seats_available, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING ${EVENT_COLUMNS}`,
      [
        input.id,
        input.eventCode,
        input.name,
        input.venue,
        input.category,
        input.eventTime,
        input.ticketPriceCents,
        input.seatsAvailable,
        input.createdBy
      ]
    );
    return mapRow(result.rows[0]!);
  }

  async findById(id: string): Promise<EventRecord | null> {
    if (!isValidUuid(id)) return null;
    const result = await this.db.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  }

  async findByCode(code: string): Promise<EventRecord | null> {
    const result = await this.db.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} FROM events WHERE LOWER(event_code) = LOWER($1)`,
      [code]
    );
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  }

  async listUpcoming(now: Date): Promise<EventRecord[]> {
    const result = await this.db.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} FROM events WHERE event_time > $1 ORDER BY event_time ASC`,
      [now]
    );
    return result.rows.map(mapRow);
  }

  async listAll(): Promise<EventRecord[]> {
    const result = await this.db.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} FROM events ORDER BY event_time ASC`
    );
    return result.rows.map(mapRow);
  }

  async search(filters: EventSearchRepoFilters, now: Date): Promise<EventRecord[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    const push = (value: unknown): string => {
      params.push(value);
      return `$${params.length}`;
    };

    if (!filters.includePast) {
      conditions.push(`event_time > ${push(now)}`);
    }
    if (filters.name) {
      conditions.push(`name ILIKE ${push(`%${filters.name}%`)}`);
    }
    if (filters.venue) {
      conditions.push(`venue ILIKE ${push(`%${filters.venue}%`)}`);
    }
    if (filters.category) {
      conditions.push(`LOWER(category) = LOWER(${push(filters.category)})`);
    }
    if (filters.from) {
      conditions.push(`event_time >= ${push(filters.from)}`);
    }
    if (filters.to) {
      conditions.push(`event_time <= ${push(filters.to)}`);
    }
    if (filters.minPriceCents !== undefined) {
      conditions.push(`ticket_price_cents >= ${push(filters.minPriceCents)}`);
    }
    if (filters.maxPriceCents !== undefined) {
      conditions.push(`ticket_price_cents <= ${push(filters.maxPriceCents)}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await this.db.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} FROM events ${whereClause} ORDER BY event_time ASC`,
      params
    );
    return result.rows.map(mapRow);
  }

  async update(id: string, patch: UpdateEventRecordPatch): Promise<EventRecord | null> {
    if (!isValidUuid(id)) return null;

    const sets: string[] = [];
    const params: unknown[] = [id];

    const addField = (column: string, value: unknown): void => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (patch.eventCode !== undefined) addField('event_code', patch.eventCode);
    if (patch.name !== undefined) addField('name', patch.name);
    if (patch.venue !== undefined) addField('venue', patch.venue);
    if (patch.category !== undefined) addField('category', patch.category);
    if (patch.eventTime !== undefined) addField('event_time', patch.eventTime);
    if (patch.ticketPriceCents !== undefined)
      addField('ticket_price_cents', patch.ticketPriceCents);
    if (patch.seatsAvailable !== undefined) addField('seats_available', patch.seatsAvailable);

    if (sets.length === 0) {
      return this.findById(id);
    }

    sets.push('updated_at = NOW()');
    const result = await this.db.query<EventRow>(
      `UPDATE events SET ${sets.join(', ')} WHERE id = $1 RETURNING ${EVENT_COLUMNS}`,
      params
    );
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  }

  async delete(id: string): Promise<boolean> {
    if (!isValidUuid(id)) return false;
    const result = await this.db.query('DELETE FROM events WHERE id = $1', [id]);
    return Boolean(result.rowCount && result.rowCount > 0);
  }

  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    if (!isValidUuid(id)) return null;
    const result = await this.db.query<EventRow>(
      `UPDATE events
       SET seats_available = seats_available + $2, updated_at = NOW()
       WHERE id = $1
       RETURNING ${EVENT_COLUMNS}`,
      [id, seats]
    );
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  }
}
