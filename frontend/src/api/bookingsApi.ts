import { baseApi } from './baseApi';
import type { BookingItem } from '../types/api';

export const bookingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyBookings: builder.query<BookingItem[], void>({
      query: () => '/bookings/me',
      transformResponse: (response: { bookings: BookingItem[] }) => response.bookings,
      providesTags: ['Bookings']
    }),
    bookTickets: builder.mutation<BookingItem, { eventId: string; tickets: number }>({
      query: ({ eventId, tickets }) => ({
        url: `/events/${eventId}/book`,
        method: 'POST',
        body: { tickets }
      }),
      transformResponse: (response: { booking: BookingItem }) => response.booking,
      invalidatesTags: ['Events', 'Bookings']
    }),
    cancelBooking: builder.mutation<BookingItem, string>({
      query: (bookingId) => ({
        url: `/bookings/${bookingId}/cancel`,
        method: 'POST'
      }),
      transformResponse: (response: { booking: BookingItem }) => response.booking,
      invalidatesTags: ['Events', 'Bookings']
    })
  })
});

export const { useGetMyBookingsQuery, useBookTicketsMutation, useCancelBookingMutation } =
  bookingsApi;
