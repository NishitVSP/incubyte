import request from 'supertest';
import { createApp } from '../../src/app';
import { AuthService } from '../../src/services/auth.service';
import { BookingsService } from '../../src/services/bookings.service';
import { EventsService } from '../../src/services/events.service';
import { HealthService } from '../../src/services/health.service';
import { hashPassword } from '../../src/services/password';
import { createInMemoryStore } from '../helpers/fakes';

describe('HTTP API contract', () => {
  const jwtSecret = 'test-http-api-secret-at-least-16';
  let currentTime = new Date('2026-12-15T12:00:00.000Z');

  async function setupApp() {
    currentTime = new Date('2026-12-15T12:00:00.000Z');
    const store = createInMemoryStore(currentTime);
    const clock = { now: () => currentTime };

    // Seed an admin account directly in store
    store.users.push({
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: await hashPassword('AdminPass123!'),
      role: 'admin',
      createdAt: currentTime
    });

    const authService = new AuthService(store.userRepo, { jwtSecret, jwtExpiresIn: '1h' });
    const eventsService = new EventsService(store.eventRepo, clock);
    const bookingsService = new BookingsService(store.bookingRepo, clock);
    const healthService = new HealthService();

    const app = createApp({
      jwtSecret,
      corsOrigin: 'http://localhost:5173',
      authService,
      eventsService,
      bookingsService,
      healthService
    });

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'AdminPass123!' });
    const adminToken = adminLogin.body.token as string;

    const userRegister = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Regular User', email: 'user@example.com', password: 'UserPass123!' });
    const userToken = userRegister.body.token as string;

    return { app, store, adminToken, userToken };
  }

  it('returns health status', async () => {
    const { app } = await setupApp();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects unauthenticated access to protected endpoints', async () => {
    const { app } = await setupApp();
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('enforces admin-only RBAC on event creation, update, deletion, and seat additions', async () => {
    const { app, adminToken, userToken } = await setupApp();

    const forbiddenCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: 'CON-1',
        name: 'Indie Night',
        venue: 'Hall A',
        category: 'concert',
        dateTime: '2026-12-20T19:00:00.000Z',
        ticketPrice: 30,
        seatsAvailable: 40
      });
    expect(forbiddenCreate.status).toBe(403);

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CON-1',
        name: 'Indie Night',
        venue: 'Hall A',
        category: 'concert',
        dateTime: '2026-12-20T19:00:00.000Z',
        ticketPrice: 30,
        seatsAvailable: 40
      });
    expect(created.status).toBe(201);
    const eventId = created.body.event.id as string;

    const addSeats = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(addSeats.status).toBe(200);
    expect(addSeats.body.event.seatsAvailable).toBe(50);

    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ venue: 'Main Arena' });
    expect(updated.status).toBe(200);
    expect(updated.body.event.venue).toBe('Main Arena');

    const deleted = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(200);
  });

  it('supports searching events, booking tickets, listing my bookings, and cancelling', async () => {
    const { app, adminToken, userToken } = await setupApp();

    const evRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CONF-2026',
        name: 'Craft Conf',
        venue: 'Pune Convention',
        category: 'conference',
        dateTime: '2026-12-22T10:00:00.000Z',
        ticketPrice: 120,
        seatsAvailable: 5
      });
    const eventId = evRes.body.event.id as string;

    const searchRes = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ category: 'conference', minPrice: '100', maxPrice: '150' });
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.events).toHaveLength(1);

    const badBook = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1.5 });
    expect(badBook.status).toBe(400);

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking.totalPrice).toBe(240);
    const bookingId = bookRes.body.booking.id as string;

    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings).toHaveLength(1);

    // Different user (even admin) cannot cancel someone else's booking
    const forbiddenCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(forbiddenCancel.status).toBe(403);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');

    const doubleCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(doubleCancel.status).toBe(409);
  });
});
