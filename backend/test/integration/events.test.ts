import request from 'supertest';
import { createApp } from '../../src/app';
import { createId } from '../../src/db/ids';
import { PgBookingRepository } from '../../src/repositories/bookings.repo';
import { PgEventRepository } from '../../src/repositories/events.repo';
import { PgUserRepository } from '../../src/repositories/users.repo';
import { AuthService } from '../../src/services/auth.service';
import { BookingsService } from '../../src/services/bookings.service';
import { EventsService } from '../../src/services/events.service';
import { HealthService } from '../../src/services/health.service';
import { hashPassword } from '../../src/services/password';
import { setupTestDb } from '../helpers/db';

describe('Events API (PostgreSQL integration)', () => {
  let db: Awaited<ReturnType<typeof setupTestDb>>;
  const jwtSecret = 'integration-test-secret-12345';

  function buildApp() {
    return createApp({
      jwtSecret,
      authService: new AuthService(new PgUserRepository(db.pool), {
        jwtSecret,
        jwtExpiresIn: '1h'
      }),
      eventsService: new EventsService(new PgEventRepository(db.pool)),
      bookingsService: new BookingsService(new PgBookingRepository(db.pool)),
      healthService: new HealthService(db.pool)
    });
  }

  beforeAll(async () => {
    db = await setupTestDb();
  });

  beforeEach(async () => {
    await db.reset();
  });

  afterAll(async () => {
    await db.close();
  });

  it('persists events, enforces unique eventCode, searches by filters, and adds seats', async () => {
    const app = buildApp();
    const users = new PgUserRepository(db.pool);
    await users.create({
      id: createId(),
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash: await hashPassword('AdminPass123!'),
      role: 'admin'
    });

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'AdminPass123!' });
    const adminToken = login.body.token as string;

    const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PG-EVT-1',
        name: 'PostgreSQL Conf',
        venue: 'Grand Arena',
        category: 'conference',
        dateTime: futureDate,
        ticketPrice: 75.5,
        seatsAvailable: 20
      });
    expect(created.status).toBe(201);
    const eventId = created.body.event.id as string;

    const duplicate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'pg-evt-1',
        name: 'Duplicate Conf',
        venue: 'Other Hall',
        category: 'conference',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 10
      });
    expect(duplicate.status).toBe(409);

    const search = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ venue: 'Arena', minPrice: '70', maxPrice: '80' });
    expect(search.status).toBe(200);
    expect(search.body.events).toHaveLength(1);

    const added = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 30 });
    expect(added.status).toBe(200);
    expect(added.body.event.seatsAvailable).toBe(50);
  });
});
