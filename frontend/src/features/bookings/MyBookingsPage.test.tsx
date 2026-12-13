import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import type { BookingItem } from '../../types/api';
import { MyBookingsPage } from './MyBookingsPage';

const cancelMock = vi.fn();
const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();

const bookingsData: BookingItem[] = [
  {
    id: 'bk-1',
    userId: 'u-1',
    eventId: 'evt-1',
    tickets: 2,
    unitPrice: 50,
    totalPrice: 100,
    status: 'confirmed',
    bookedAt: '2026-12-13T10:00:00.000Z',
    cancelledAt: null,
    event: {
      id: 'evt-1',
      eventCode: 'CON-101',
      name: 'Acoustic Evening',
      venue: 'Pavilion',
      category: 'concert',
      dateTime: futureDate
    }
  },
  {
    id: 'bk-2',
    userId: 'u-1',
    eventId: 'evt-2',
    tickets: 1,
    unitPrice: 40,
    totalPrice: 40,
    status: 'cancelled',
    bookedAt: '2026-12-12T10:00:00.000Z',
    cancelledAt: '2026-12-12T12:00:00.000Z',
    event: {
      id: 'evt-2',
      eventCode: 'THE-202',
      name: 'Stage Play',
      venue: 'Blackbox',
      category: 'theatre',
      dateTime: futureDate
    }
  },
  {
    id: 'bk-3',
    userId: 'u-1',
    eventId: 'evt-3',
    tickets: 1,
    unitPrice: 25,
    totalPrice: 25,
    status: 'confirmed',
    bookedAt: '2026-12-10T10:00:00.000Z',
    cancelledAt: null,
    event: {
      id: 'evt-3',
      eventCode: 'PAST-303',
      name: 'Past Summit',
      venue: 'Hall C',
      category: 'conference',
      dateTime: pastDate
    }
  }
];

vi.mock('../../api/bookingsApi', () => ({
  useGetMyBookingsQuery: () => ({ data: bookingsData, isLoading: false, isError: false }),
  useCancelBookingMutation: () => [cancelMock, { isLoading: false }]
}));

describe('MyBookingsPage', () => {
  beforeEach(() => {
    cancelMock.mockReset();
  });

  it('lists bookings and disables cancellation for already cancelled or started events', () => {
    renderWithProviders(<MyBookingsPage />);

    const activeRow = screen.getByTestId('booking-row-bk-1');
    expect(within(activeRow).getByRole('button', { name: /cancel/i })).toBeEnabled();

    const cancelledRow = screen.getByTestId('booking-row-bk-2');
    expect(within(cancelledRow).getByRole('button', { name: /cancel/i })).toBeDisabled();

    const startedRow = screen.getByTestId('booking-row-bk-3');
    expect(within(startedRow).getByRole('button', { name: /cancel/i })).toBeDisabled();
  });

  it('calls cancelBooking mutation for an eligible confirmed booking', async () => {
    const user = userEvent.setup();
    cancelMock.mockReturnValue({ unwrap: () => Promise.resolve({}) });

    renderWithProviders(<MyBookingsPage />);
    const activeRow = screen.getByTestId('booking-row-bk-1');
    await user.click(within(activeRow).getByRole('button', { name: /cancel/i }));

    expect(cancelMock).toHaveBeenCalledWith('bk-1');
  });
});
