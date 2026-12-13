export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const EVENT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'festival',
  'workshop',
  'other'
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];
