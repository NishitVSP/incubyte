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

describe('Bookings API (PostgreSQL integration)', () => {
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

  it('prevents overselling under concurrent booking requests and restores seats on cancel', async () => {
    const app = buildApp();
    const users = new PgUserRepository(db.pool);
    const admin = await users.create({
      id: createId(),
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash: await hashPassword('AdminPass123!'),
      role: 'admin'
    });

    const events = new PgEventRepository(db.pool);
    const event = await events.create({
      id: createId(),
      eventCode: 'RACE-1',
      name: 'Limited Acoustic Set',
      venue: 'Studio 9',
      category: 'concert',
      eventTime: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      ticketPriceCents: 4000,
      seatsAvailable: 3,
      createdBy: admin.id
    });

    const userA = await request(app)
      .post('/api/auth/register')
      .send({ name: 'User A', email: 'a@example.com', password: 'Password123!' });
    const userB = await request(app)
      .post('/api/auth/register')
      .send({ name: 'User B', email: 'b@example.com', password: 'Password123!' });

    const tokenA = userA.body.token as string;
    const tokenB = userB.body.token as string;

    // Two concurrent requests for 2 seats each when only 3 seats exist
    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ tickets: 2 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ tickets: 2 })
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const winnerToken = resA.status === 201 ? tokenA : tokenB;
    const winnerBookingId = (
      resA.status === 201 ? resA.body.booking.id : resB.body.booking.id
    ) as string;

    const cancelled = await request(app)
      .post(`/api/bookings/${winnerBookingId}/cancel`)
      .set('Authorization', `Bearer ${winnerToken}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.booking.status).toBe('cancelled');

    const refreshed = await events.findById(event.id);
    expect(refreshed?.seatsAvailable).toBe(3);
  });
});
