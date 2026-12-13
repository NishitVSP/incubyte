import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { logger } from '../observability/logger';
import { verifyAccessToken } from '../services/token';
import type { RealtimeNotifier } from './notify';

export interface RealtimeServerOptions {
  jwtSecret: string;
  corsOrigin: string;
}

const EVENTS_ROOM = 'events:live';
const userRoom = (userId: string) => `user:${userId}`;

/**
 * Attaches a JWT-authenticated Socket.IO server to the given HTTP server.
 */
export function createRealtimeServer(
  httpServer: HttpServer,
  options: RealtimeServerOptions
): Server {
  const origins = options.corsOrigin.split(',').map((item) => item.trim());
  const io = new Server(httpServer, {
    cors: {
      origin: origins,
      credentials: true
    }
  });

  io.use((socket, next) => {
    const authToken =
      typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : null;
    const header = socket.handshake.headers.authorization;
    const bearerToken =
      typeof header === 'string' && header.startsWith('Bearer ')
        ? header.slice('Bearer '.length).trim()
        : null;
    const token = authToken ?? bearerToken;

    if (!token) {
      next(new Error('Authentication required'));
      return;
    }

    try {
      const claims = verifyAccessToken(token, options.jwtSecret);
      socket.data.userId = claims.sub;
      socket.data.role = claims.role;
      next();
    } catch {
      next(new Error('Invalid or expired access token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string | undefined;
    void socket.join(EVENTS_ROOM);
    if (userId) {
      void socket.join(userRoom(userId));
    }
    logger.info('socket_connected', { socketId: socket.id, userId });

    socket.on('disconnect', () => {
      logger.info('socket_disconnected', { socketId: socket.id, userId });
    });
  });

  return io;
}

/**
 * Creates a `RealtimeNotifier` backed by a live Socket.IO `Server`.
 */
export function createSocketNotifier(io: Server): RealtimeNotifier {
  return {
    eventCreated(event) {
      io.to(EVENTS_ROOM).emit('event:created', event);
    },
    eventUpdated(event) {
      io.to(EVENTS_ROOM).emit('event:updated', event);
    },
    eventDeleted(eventId) {
      io.to(EVENTS_ROOM).emit('event:deleted', { id: eventId });
    },
    seatsChanged(payload) {
      io.to(EVENTS_ROOM).emit('event:seats', payload);
    },
    bookingChanged(booking) {
      io.to(userRoom(booking.userId)).emit('booking:changed', booking);
    }
  };
}
