import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getApiBaseUrl } from '../lib/env';

interface AuthStateCarrier {
  auth?: {
    token: string | null;
  };
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: `${getApiBaseUrl()}/api`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as AuthStateCarrier).auth?.token;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    }
  }),
  tagTypes: ['Events', 'Bookings', 'Auth'],
  endpoints: () => ({})
});
