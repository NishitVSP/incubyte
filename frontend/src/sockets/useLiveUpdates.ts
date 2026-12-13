import { useEffect, useState } from 'react';
import { baseApi } from '../api/baseApi';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { createLiveSocket } from './client';

export type SocketConnectionStatus = 'offline' | 'connecting' | 'live';

/**
 * Connects to Socket.IO while authenticated and keeps RTK Query event/booking caches synchronized.
 */
export function useLiveUpdates(): SocketConnectionStatus {
  const token = useAppSelector((state) => state.auth.token);
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState<SocketConnectionStatus>(token ? 'connecting' : 'offline');

  useEffect(() => {
    if (!token) {
      setStatus('offline');
      return undefined;
    }

    setStatus('connecting');
    const socket = createLiveSocket(token);

    const refreshEvents = () => {
      dispatch(baseApi.util.invalidateTags(['Events']));
    };
    const refreshBookings = () => {
      dispatch(baseApi.util.invalidateTags(['Bookings']));
    };

    socket.on('connect', () => setStatus('live'));
    socket.on('disconnect', () => setStatus('connecting'));
    socket.on('connect_error', () => setStatus('offline'));

    socket.on('event:created', refreshEvents);
    socket.on('event:updated', refreshEvents);
    socket.on('event:deleted', refreshEvents);
    socket.on('event:seats', refreshEvents);
    socket.on('booking:changed', refreshBookings);

    return () => {
      socket.disconnect();
    };
  }, [token, dispatch]);

  return status;
}
