import http from 'node:http';
import request from 'supertest';
import { io as ioClient, type Socket } from 'socket.io-client';
import { createApp } from '../../src/app';
import { createId } from '../../src/db/ids';
import { createRealtimeServer, createSocketNotifier } from '../../src/realtime/io';
import { PgBookingRepository } from '../../src/repositories/bookings.repo';
import { PgEventRepository } from '../../src/repositories/events.repo';
import { PgUserRepository } from '../../src/repositories/users.repo';
import { AuthService } from '../../src/services/auth.service';
import { BookingsService } from '../../src/services/bookings.service';
import { EventsService } from '../../src/services/events.service';
import { HealthService } from '../../src/services/health.service';
import { hashPassword } from '../../src/services/password';
import { setupTestDb } from '../helpers/db';

function waitForEvent<T>(socket: Socket, eventName: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for socket event "${eventName}"`));
    }, 5000);
    socket.once(eventName, (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

describe('Socket.IO realtime updates (integration)', () => {
  let db: Awaited<ReturnType<typeof setupTestDb>>;
  const jwtSecret = 'realtime-integration-secret-12345';

  beforeAll(async () => {
    db = await setupTestDb();
  });

  beforeEach(async () => {
    await db.reset();
  });

  afterAll(async () => {
    await db.close();
  });

  it('rejects unauthenticated sockets and broadcasts live event & seat updates', async () => {
    const httpServer = http.createServer();
    const io = createRealtimeServer(httpServer, {
      jwtSecret,
      corsOrigin: 'http://localhost:5173'
    });
    const notifier = createSocketNotifier(io);

    const app = createApp({
      jwtSecret,
      authService: new AuthService(new PgUserRepository(db.pool), {
        jwtSecret,
        jwtExpiresIn: '1h'
      }),
      eventsService: new EventsService(new PgEventRepository(db.pool), undefined, notifier),
      bookingsService: new BookingsService(new PgBookingRepository(db.pool), undefined, notifier),
      healthService: new HealthService(db.pool)
    });
    httpServer.on('request', app);

    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const address = httpServer.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const baseUrl = `http://localhost:${port}`;

    const users = new PgUserRepository(db.pool);
    await users.create({
      id: createId(),
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash: await hashPassword('AdminPass123!'),
      role: 'admin'
    });

    const adminLogin = await request(baseUrl)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'AdminPass123!' });
    const adminToken = adminLogin.body.token as string;

    const userReg = await request(baseUrl)
      .post('/api/auth/register')
      .send({ name: 'Live User', email: 'live@example.com', password: 'UserPass123!' });
    const userToken = userReg.body.token as string;

    // 1. Unauthenticated connection must be rejected
    const badSocket = ioClient(baseUrl, { transports: ['websocket'], reconnection: false });
    await expect(
      new Promise<void>((resolve, reject) => {
        badSocket.on('connect', () => reject(new Error('Should not connect without token')));
        badSocket.on('connect_error', () => resolve());
      })
    ).resolves.toBeUndefined();
    badSocket.close();

    // 2. Authenticated user connects and receives live event:created & event:seats
    const userSocket = ioClient(baseUrl, {
      auth: { token: userToken },
      transports: ['websocket'],
      reconnection: false
    });
    await new Promise<void>((resolve, reject) => {
      userSocket.on('connect', () => resolve());
      userSocket.on('connect_error', reject);
    });

    const createdPromise = waitForEvent<{ id: string; seatsAvailable: number }>(
      userSocket,
      'event:created'
    );

    const createRes = await request(baseUrl)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'LIVE-01',
        name: 'Realtime Concert',
        venue: 'Arena X',
        category: 'concert',
        dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        ticketPrice: 40,
        seatsAvailable: 12
      });
    expect(createRes.status).toBe(201);

    const createdEvent = await createdPromise;
    expect(createdEvent.id).toBe(createRes.body.event.id);
    expect(createdEvent.seatsAvailable).toBe(12);

    const seatsPromise = waitForEvent<{ eventId: string; seatsAvailable: number }>(
      userSocket,
      'event:seats'
    );
    const bookingPromise = waitForEvent<{ id: string; status: string }>(
      userSocket,
      'booking:changed'
    );

    const bookRes = await request(baseUrl)
      .post(`/api/events/${createdEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });
    expect(bookRes.status).toBe(201);

    const [seatsPayload, bookingPayload] = await Promise.all([seatsPromise, bookingPromise]);
    expect(seatsPayload).toEqual({ eventId: createdEvent.id, seatsAvailable: 9 });
    expect(bookingPayload.id).toBe(bookRes.body.booking.id);
    expect(bookingPayload.status).toBe('confirmed');

    userSocket.close();
    await new Promise<void>((resolve) => io.close(() => resolve()));
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  });
});
