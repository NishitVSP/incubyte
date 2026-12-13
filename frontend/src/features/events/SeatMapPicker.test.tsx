import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SeatMapPicker } from './SeatMapPicker';

describe('SeatMapPicker', () => {
  it('renders a cinema screen layout for movie events and toggles seat selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <SeatMapPicker
        eventId="evt-movie-1"
        category="movie"
        seatsAvailable={18}
        selectedSeats={[]}
        onChangeSelectedSeats={onChange}
      />
    );

    expect(screen.getByText(/cinema screen/i)).toBeInTheDocument();
    const availableSeats = screen.getAllByRole('button', { name: /available/i });
    expect(availableSeats.length).toBeGreaterThanOrEqual(18);

    await user.click(availableSeats[0]!);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]).toHaveLength(1);
  });

  it('renders a stadium oval with selectable stands for sports events', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <SeatMapPicker
        eventId="evt-sport-1"
        category="sports"
        seatsAvailable={24}
        selectedSeats={[]}
        onChangeSelectedSeats={onChange}
      />
    );

    expect(screen.getByText(/stadium pitch/i)).toBeInTheDocument();
    const eastStand = screen.getByRole('button', { name: /east stand/i });
    await user.click(eastStand);
    expect(screen.getByText(/viewing: east stand/i)).toBeInTheDocument();
  });

  it('renders a comedy mic stage and cabaret layout for comedy events', () => {
    render(
      <SeatMapPicker
        eventId="evt-comedy-1"
        category="comedy"
        seatsAvailable={16}
        selectedSeats={[]}
        onChangeSelectedSeats={vi.fn()}
      />
    );

    expect(screen.getByText(/comedy stage/i)).toBeInTheDocument();
    expect(screen.getByText(/front cabaret/i)).toBeInTheDocument();
  });
});
