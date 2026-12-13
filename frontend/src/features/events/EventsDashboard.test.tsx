import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import type { EventItem } from '../../types/api';
import { EventsDashboard } from './EventsDashboard';

const bookTicketsMock = vi.fn();

const upcomingDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

const sampleEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Midnight Quartet',
    venue: 'Grand Hall',
    category: 'concert',
    dateTime: upcomingDate,
    ticketPrice: 45,
    seatsAvailable: 12,
    createdAt: upcomingDate,
    updatedAt: upcomingDate
  },
  {
    id: 'evt-2',
    eventCode: 'SPT-202',
    name: 'City Finals',
    venue: 'Turf Arena',
    category: 'sports',
    dateTime: upcomingDate,
    ticketPrice: 30,
    seatsAvailable: 0,
    createdAt: upcomingDate,
    updatedAt: upcomingDate
  },
  {
    id: 'evt-3',
    eventCode: 'OLD-303',
    name: 'Morning Briefing',
    venue: 'Studio B',
    category: 'conference',
    dateTime: pastDate,
    ticketPrice: 20,
    seatsAvailable: 5,
    createdAt: pastDate,
    updatedAt: pastDate
  }
];

vi.mock('../../api/eventsApi', () => ({
  useGetEventsQuery: () => ({ data: sampleEvents, isLoading: false, isError: false }),
  useSearchEventsQuery: () => ({ data: [sampleEvents[0]], isLoading: false, isError: false })
}));

vi.mock('../../api/bookingsApi', () => ({
  useBookTicketsMutation: () => [bookTicketsMock, { isLoading: false }]
}));

describe('EventsDashboard', () => {
  beforeEach(() => {
    bookTicketsMock.mockReset();
  });

  it('renders upcoming events and disables Book for sold out and started events', () => {
    renderWithProviders(<EventsDashboard />);

    const availableRow = screen.getByTestId('event-row-evt-1');
    expect(within(availableRow).getByRole('button', { name: /book/i })).toBeEnabled();

    const soldOutRow = screen.getByTestId('event-row-evt-2');
    expect(within(soldOutRow).getByRole('button', { name: /sold out/i })).toBeDisabled();

    const pastRow = screen.getByTestId('event-row-evt-3');
    expect(within(pastRow).getByRole('button', { name: /started/i })).toBeDisabled();
  });

  it('opens booking dialog, calculates total price, and submits ticket booking', async () => {
    const user = userEvent.setup();
    bookTicketsMock.mockReturnValue({
      unwrap: () => Promise.resolve({ id: 'booking-1' })
    });

    renderWithProviders(<EventsDashboard />);

    const availableRow = screen.getByTestId('event-row-evt-1');
    await user.click(within(availableRow).getByRole('button', { name: /book/i }));

    const dialog = screen.getByRole('dialog');
    const qtyInput = within(dialog).getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');

    expect(within(dialog).getByText('$135.00')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /confirm booking/i }));
    expect(bookTicketsMock).toHaveBeenCalledWith({ eventId: 'evt-1', tickets: 3 });
  });

  it('activates search filters and clears them cleanly', async () => {
    const user = userEvent.setup();
    renderWithProviders(<EventsDashboard />);

    const nameInput = screen.getByLabelText(/event name/i);
    await user.type(nameInput, 'Midnight');

    expect(screen.getByRole('button', { name: /clear filters/i })).toBeInTheDocument();
    expect(screen.getByTestId('event-row-evt-1')).toBeInTheDocument();
    expect(screen.queryByTestId('event-row-evt-2')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(nameInput).toHaveValue('');
    expect(screen.getByTestId('event-row-evt-2')).toBeInTheDocument();
  });
});
