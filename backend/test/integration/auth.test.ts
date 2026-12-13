import request from 'supertest';
import { createApp } from '../../src/app';
import { AuthService } from '../../src/services/auth.service';
import { BookingsService } from '../../src/services/bookings.service';
import { EventsService } from '../../src/services/events.service';
import { HealthService } from '../../src/services/health.service';
import { PgBookingRepository } from '../../src/repositories/bookings.repo';
import { PgEventRepository } from '../../src/repositories/events.repo';
import { PgUserRepository } from '../../src/repositories/users.repo';
import { setupTestDb } from '../helpers/db';

describe('Auth API (PostgreSQL integration)', () => {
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

  it('registers, logs in, and returns profile via /api/auth/me', async () => {
    const app = buildApp();

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Nishit',
      email: 'nishit@example.com',
      password: 'StrongPassword1!'
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe('user');

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Nishit Dup',
      email: 'NISHIT@example.com',
      password: 'StrongPassword1!'
    });
    expect(dup.status).toBe(409);

    const login = await request(app).post('/api/auth/login').send({
      email: 'nishit@example.com',
      password: 'StrongPassword1!'
    });
    expect(login.status).toBe(200);
    const token = login.body.token as string;

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('nishit@example.com');
  });
});
