import { io, type Socket } from 'socket.io-client';
import { getApiBaseUrl } from '../lib/env';

/**
 * Opens an authenticated Socket.IO connection using the active JWT token.
 */
export function createLiveSocket(token: string): Socket {
  const baseUrl = getApiBaseUrl();
  return io(baseUrl || undefined, {
    auth: { token },
    transports: ['websocket', 'polling'],
    autoConnect: true
  });
}
