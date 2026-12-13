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

describe('PostgreSQL concurrency stampede & search stress (integration)', () => {
  let db: Awaited<ReturnType<typeof setupTestDb>>;
  const jwtSecret = 'stress-integration-secret-12345';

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

  it('prevents overselling under a 10-way concurrent booking stampede for 4 remaining seats', async () => {
    const app = buildApp();
    const usersRepo = new PgUserRepository(db.pool);
    const eventsRepo = new PgEventRepository(db.pool);

    const admin = await usersRepo.create({
      id: createId(),
      name: 'Admin',
      email: 'admin@stress.com',
      passwordHash: await hashPassword('AdminPass123!'),
      role: 'admin'
    });

    const event = await eventsRepo.create({
      id: createId(),
      eventCode: 'STAMP-4',
      name: 'Intimate Comedy Cellar',
      venue: 'Basement Room',
      category: 'comedy',
      eventTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      ticketPriceCents: 1500,
      seatsAvailable: 4,
      createdBy: admin.id
    });

    const buyerTokens: string[] = [];
    for (let i = 0; i < 10; i += 1) {
      const reg = await request(app)
        .post('/api/auth/register')
        .send({
          name: `Buyer ${i}`,
          email: `buyer${i}@stress.com`,
          password: 'Password123!'
        });
      buyerTokens.push(reg.body.token as string);
    }

    const responses = await Promise.all(
      buyerTokens.map((token) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 1 })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(4);
    expect(conflicts).toHaveLength(6);

    const updatedEvent = await eventsRepo.findById(event.id);
    expect(updatedEvent?.seatsAvailable).toBe(0);
  });

  it('filters PostgreSQL search across name, venue, category, date range, and price range', async () => {
    const app = buildApp();
    const usersRepo = new PgUserRepository(db.pool);
    await usersRepo.create({
      id: createId(),
      name: 'Admin',
      email: 'admin@search.com',
      passwordHash: await hashPassword('AdminPass123!'),
      role: 'admin'
    });

    const adminToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@search.com', password: 'AdminPass123!' })
    ).body.token as string;

    const d1 = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    const d2 = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const dPast = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send({
      eventCode: 'SRCH-1',
      name: 'Neon IMAX Premiere',
      venue: 'PVR Delhi',
      category: 'movie',
      dateTime: d1,
      ticketPrice: 18,
      seatsAvailable: 30
    });
    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send({
      eventCode: 'SRCH-2',
      name: 'Neon Jazz Live',
      venue: 'Blue Note Mumbai',
      category: 'concert',
      dateTime: d2,
      ticketPrice: 75,
      seatsAvailable: 30
    });
    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send({
      eventCode: 'SRCH-3',
      name: 'Neon Past Show',
      venue: 'PVR Delhi',
      category: 'movie',
      dateTime: dPast,
      ticketPrice: 18,
      seatsAvailable: 30
    });

    const res = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({
        name: 'neon',
        venue: 'pvr',
        category: 'movie',
        minPrice: '15',
        maxPrice: '20',
        from: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        to: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
      });

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].eventCode).toBe('SRCH-1');

    // Deleting event with existing bookings cascades cleanly
    const eventId = res.body.events[0].id as string;
    const book = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ tickets: 2 });
    expect(book.status).toBe(201);

    const del = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(del.status).toBe(200);
  });
});
