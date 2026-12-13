import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import type { EventItem } from '../../types/api';
import { AdminDeskPage } from './AdminDeskPage';

const createEventMock = vi.fn();
const updateEventMock = vi.fn();
const deleteEventMock = vi.fn();
const addSeatsMock = vi.fn();

const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();

const adminEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CONF-10',
    name: 'Systems Con',
    venue: 'Hall 1',
    category: 'conference',
    dateTime: futureDate,
    ticketPrice: 80,
    seatsAvailable: 25,
    createdAt: futureDate,
    updatedAt: futureDate
  }
];

vi.mock('../../api/eventsApi', () => ({
  useGetEventsQuery: () => ({ data: adminEvents, isLoading: false, isError: false }),
  useCreateEventMutation: () => [createEventMock, { isLoading: false }],
  useUpdateEventMutation: () => [updateEventMock, { isLoading: false }],
  useDeleteEventMutation: () => [deleteEventMock, { isLoading: false }],
  useAddSeatsMutation: () => [addSeatsMock, { isLoading: false }]
}));

describe('AdminDeskPage', () => {
  beforeEach(() => {
    createEventMock.mockReset();
    updateEventMock.mockReset();
    deleteEventMock.mockReset();
    addSeatsMock.mockReset();
  });

  it('adds seats to an existing event and triggers delete', async () => {
    const user = userEvent.setup();
    addSeatsMock.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    deleteEventMock.mockReturnValue({ unwrap: () => Promise.resolve({}) });

    renderWithProviders(<AdminDeskPage />);

    const row = screen.getByTestId('admin-event-row-evt-1');
    await user.click(within(row).getByRole('button', { name: /\+ seats/i }));

    const dialog = screen.getByRole('dialog');
    const seatsInput = within(dialog).getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '50');
    await user.click(within(dialog).getByRole('button', { name: /add seats/i }));

    expect(addSeatsMock).toHaveBeenCalledWith({ id: 'evt-1', seats: 50 });

    await user.click(within(row).getByRole('button', { name: /delete/i }));
    expect(deleteEventMock).toHaveBeenCalledWith('evt-1');
  });

  it('opens create event dialog and submits a new event', async () => {
    const user = userEvent.setup();
    createEventMock.mockReturnValue({ unwrap: () => Promise.resolve({}) });

    renderWithProviders(<AdminDeskPage />);
    await user.click(screen.getByRole('button', { name: /new event/i }));

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/event code/i), 'CON-99');
    await user.type(within(dialog).getByLabelText(/event name/i), 'Jazz Expo');
    await user.type(within(dialog).getByLabelText(/venue/i), 'Opera House');
    await user.clear(within(dialog).getByLabelText(/ticket price/i));
    await user.type(within(dialog).getByLabelText(/ticket price/i), '45');
    await user.clear(within(dialog).getByLabelText(/seats available/i));
    await user.type(within(dialog).getByLabelText(/seats available/i), '100');

    await user.click(within(dialog).getByRole('button', { name: /create event/i }));
    expect(createEventMock).toHaveBeenCalledTimes(1);
  });

  it('edits an existing event and validates seat addition counts', async () => {
    const user = userEvent.setup();
    updateEventMock.mockReturnValue({ unwrap: () => Promise.resolve({}) });

    renderWithProviders(<AdminDeskPage />);
    const row = screen.getByTestId('admin-event-row-evt-1');

    // Invalid 0 seat addition rejected inline
    await user.click(within(row).getByRole('button', { name: /\+ seats/i }));
    let dialog = screen.getByRole('dialog');
    const seatsInput = within(dialog).getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '0');
    await user.click(within(dialog).getByRole('button', { name: /add seats/i }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/at least 1/i);
    expect(addSeatsMock).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: /cancel/i }));

    // Edit existing event
    await user.click(within(row).getByRole('button', { name: /^edit$/i }));
    dialog = screen.getByRole('dialog');
    const venueInput = within(dialog).getByLabelText(/venue/i);
    await user.clear(venueInput);
    await user.type(venueInput, 'Updated Arena');
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));

    expect(updateEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'evt-1',
        patch: expect.objectContaining({ venue: 'Updated Arena' })
      })
    );
  });
});
