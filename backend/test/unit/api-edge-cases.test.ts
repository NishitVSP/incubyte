import request from 'supertest';
import { createApp } from '../../src/app';
import { AuthService } from '../../src/services/auth.service';
import { BookingsService } from '../../src/services/bookings.service';
import { EventsService } from '../../src/services/events.service';
import { HealthService } from '../../src/services/health.service';
import { hashPassword } from '../../src/services/password';
import { createInMemoryStore } from '../helpers/fakes';

describe('HTTP API intensive edge cases', () => {
  const jwtSecret = 'edge-case-api-secret-at-least-16';
  let currentNow = new Date('2026-12-15T12:00:00.000Z');

  async function setup() {
    currentNow = new Date('2026-12-15T12:00:00.000Z');
    const store = createInMemoryStore(currentNow);
    const clock = { now: () => currentNow };

    store.users.push({
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Admin',
      email: 'admin@test.com',
      passwordHash: await hashPassword('AdminPass123!'),
      role: 'admin',
      createdAt: currentNow
    });

    const app = createApp({
      jwtSecret,
      authService: new AuthService(store.userRepo, { jwtSecret, jwtExpiresIn: '1h' }),
      eventsService: new EventsService(store.eventRepo, clock),
      bookingsService: new BookingsService(store.bookingRepo, clock),
      healthService: new HealthService()
    });

    const adminToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@test.com', password: 'AdminPass123!' })
    ).body.token as string;

    const userToken = (
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Buyer', email: 'buyer@test.com', password: 'UserPass123!' })
    ).body.token as string;

    return { app, store, adminToken, userToken };
  }

  it('returns 404 with requestId for unknown routes and non-existent resource IDs', async () => {
    const { app, adminToken, userToken } = await setup();

    const unknownRoute = await request(app).get('/api/does-not-exist');
    expect(unknownRoute.status).toBe(404);
    expect(unknownRoute.body.error.code).toBe('ROUTE_NOT_FOUND');
    expect(unknownRoute.body.requestId).toBeTruthy();

    const missingPut = await request(app)
      .put('/api/events/not-a-uuid')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated' });
    expect(missingPut.status).toBe(404);

    const missingDelete = await request(app)
      .delete('/api/events/00000000-0000-4000-8000-000000000999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missingDelete.status).toBe(404);

    const missingCancel = await request(app)
      .post('/api/bookings/00000000-0000-4000-8000-000000000999/cancel')
      .set('Authorization', `Bearer ${userToken}`);
    expect(missingCancel.status).toBe(404);
  });

  it('rejects malformed or missing bearer tokens consistently', async () => {
    const { app } = await setup();
    expect((await request(app).get('/api/events')).status).toBe(401);
    expect((await request(app).get('/api/events').set('Authorization', 'Basic abc')).status).toBe(
      401
    );
    expect(
      (await request(app).get('/api/events').set('Authorization', 'Bearer bad.jwt.tok')).status
    ).toBe(401);
  });

  it('preserves booking snapshot price even when admin updates ticketPrice later', async () => {
    const { app, adminToken, userToken } = await setup();

    const ev = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SNAP-1',
        name: 'Snapshot Concert',
        venue: 'Hall Z',
        category: 'concert',
        dateTime: '2026-12-25T19:00:00.000Z',
        ticketPrice: 50,
        seatsAvailable: 10
      });
    const eventId = ev.body.event.id as string;

    const booked = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(booked.status).toBe(201);
    expect(booked.body.booking.totalPrice).toBe(100);

    // Admin increases ticket price to 90 and updates event with same eventCode
    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'snap-1', ticketPrice: 90 });
    expect(updated.status).toBe(200);
    expect(updated.body.event.ticketPrice).toBe(90);

    const mine = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(mine.body.bookings[0].unitPrice).toBe(50);
    expect(mine.body.bookings[0].totalPrice).toBe(100);
  });

  it('enforces invalid search bounds, past-event visibility, and post-start cancellation blocks', async () => {
    const { app, adminToken, userToken } = await setup();

    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send({
      eventCode: 'PAST-1',
      name: 'Old Event',
      venue: 'Old Hall',
      category: 'theatre',
      dateTime: '2026-12-10T18:00:00.000Z',
      ticketPrice: 20,
      seatsAvailable: 10
    });

    const futureRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'FUT-1',
        name: 'Future Event',
        venue: 'New Hall',
        category: 'movie',
        dateTime: '2026-12-20T18:00:00.000Z',
        ticketPrice: 25,
        seatsAvailable: 2
      });
    const futureId = futureRes.body.event.id as string;

    // Regular user cannot force includePast=true
    const userList = await request(app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userList.body.events).toHaveLength(1);

    // Admin can see all with includePast=true
    const adminList = await request(app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.body.events).toHaveLength(2);

    // Invalid date and price ranges rejected
    const badDates = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ from: '2026-12-30T00:00:00.000Z', to: '2026-12-20T00:00:00.000Z' });
    expect(badDates.status).toBe(400);

    const badPrices = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ minPrice: '100', maxPrice: '50' });
    expect(badPrices.status).toBe(400);

    // Book exact remaining 2 seats, then fail booking 1 more
    const bookOk = await request(app)
      .post(`/api/events/${futureId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(bookOk.status).toBe(201);
    const bookingId = bookOk.body.booking.id as string;

    const soldOut = await request(app)
      .post(`/api/events/${futureId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(soldOut.status).toBe(409);

    // Advance clock past event start -> cannot cancel
    currentNow = new Date('2026-12-20T18:05:00.000Z');
    const lateCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(lateCancel.status).toBe(409);
    expect(lateCancel.body.error.code).toBe('EVENT_ALREADY_STARTED');
  });
});
