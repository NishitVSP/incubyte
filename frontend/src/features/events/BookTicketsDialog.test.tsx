import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import type { EventItem } from '../../types/api';
import { BookTicketsDialog } from './BookTicketsDialog';

const bookMock = vi.fn();

vi.mock('../../api/bookingsApi', () => ({
  useBookTicketsMutation: () => [bookMock, { isLoading: false }]
}));

const sampleEvent: EventItem = {
  id: 'evt-dialog-1',
  eventCode: 'MOV-77',
  name: 'Neon Metropolis',
  venue: 'Screen 1',
  category: 'movie',
  dateTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 20,
  seatsAvailable: 5,
  createdAt: '2026-12-13T00:00:00.000Z',
  updatedAt: '2026-12-13T00:00:00.000Z'
};

describe('BookTicketsDialog edge cases', () => {
  beforeEach(() => {
    bookMock.mockReset();
  });

  it('rejects zero or exceeding ticket counts without calling API', async () => {
    const user = userEvent.setup();
    renderWithProviders(<BookTicketsDialog event={sampleEvent} onClose={vi.fn()} />);

    const input = screen.getByLabelText(/number of tickets/i);

    await user.clear(input);
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/whole number of at least 1/i);
    expect(bookMock).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, '8');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/only 5 seat/i);
    expect(bookMock).not.toHaveBeenCalled();
  });

  it('shows server error message when concurrent booking fails with conflict', async () => {
    const user = userEvent.setup();
    bookMock.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          data: { error: { message: 'Not enough seats available' } }
        })
    });

    renderWithProviders(<BookTicketsDialog event={sampleEvent} onClose={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Not enough seats available');
  });

  it('syncs seat map clicks with ticket quantity and total due', async () => {
    const user = userEvent.setup();
    renderWithProviders(<BookTicketsDialog event={sampleEvent} onClose={vi.fn()} />);

    // Initial state auto-selects 1 seat ($20.00)
    expect(screen.getByText('$20.00')).toBeInTheDocument();

    // Tap another available seat on the map -> count becomes 2 ($40.00)
    const availableSeats = screen.getAllByRole('button', { name: /available/i });
    await user.click(availableSeats[0]!);
    expect(screen.getByText('$40.00')).toBeInTheDocument();
  });
});
