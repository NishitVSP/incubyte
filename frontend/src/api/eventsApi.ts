import { baseApi } from './baseApi';
import type { EventItem, EventSearchParams } from '../types/api';

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

function buildSearchQuery(params: EventSearchParams): string {
  const query = new URLSearchParams();
  if (params.name?.trim()) query.set('name', params.name.trim());
  if (params.venue?.trim()) query.set('venue', params.venue.trim());
  if (params.category?.trim()) query.set('category', params.category.trim());
  if (params.from) query.set('from', params.from);
  if (params.to) query.set('to', params.to);
  if (params.minPrice !== undefined && !Number.isNaN(params.minPrice)) {
    query.set('minPrice', String(params.minPrice));
  }
  if (params.maxPrice !== undefined && !Number.isNaN(params.maxPrice)) {
    query.set('maxPrice', String(params.maxPrice));
  }
  if (params.includePast) query.set('includePast', 'true');
  const qs = query.toString();
  return qs ? `/events/search?${qs}` : '/events/search';
}

export const eventsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getEvents: builder.query<EventItem[], { includePast?: boolean } | void>({
      query: (arg) => (arg?.includePast ? '/events?includePast=true' : '/events'),
      transformResponse: (response: { events: EventItem[] }) => response.events,
      providesTags: ['Events']
    }),
    searchEvents: builder.query<EventItem[], EventSearchParams>({
      query: (params) => buildSearchQuery(params),
      transformResponse: (response: { events: EventItem[] }) => response.events,
      providesTags: ['Events']
    }),
    createEvent: builder.mutation<EventItem, CreateEventPayload>({
      query: (body) => ({
        url: '/events',
        method: 'POST',
        body
      }),
      transformResponse: (response: { event: EventItem }) => response.event,
      invalidatesTags: ['Events']
    }),
    updateEvent: builder.mutation<EventItem, { id: string; patch: UpdateEventPayload }>({
      query: ({ id, patch }) => ({
        url: `/events/${id}`,
        method: 'PUT',
        body: patch
      }),
      transformResponse: (response: { event: EventItem }) => response.event,
      invalidatesTags: ['Events']
    }),
    deleteEvent: builder.mutation<{ deleted: boolean; id: string }, string>({
      query: (id) => ({
        url: `/events/${id}`,
        method: 'DELETE'
      }),
      invalidatesTags: ['Events']
    }),
    addSeats: builder.mutation<EventItem, { id: string; seats: number }>({
      query: ({ id, seats }) => ({
        url: `/events/${id}/add-seats`,
        method: 'POST',
        body: { seats }
      }),
      transformResponse: (response: { event: EventItem }) => response.event,
      invalidatesTags: ['Events']
    })
  })
});

export const {
  useGetEventsQuery,
  useSearchEventsQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useDeleteEventMutation,
  useAddSeatsMutation
} = eventsApi;
