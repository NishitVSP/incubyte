import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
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
    expect(screen.getAllByText(/front cabaret/i).length).toBeGreaterThanOrEqual(1);
  });

  it('disables all seats when sold out and shows front-tier note for large capacities', () => {
    const { rerender } = render(
      <SeatMapPicker
        eventId="evt-sold-out"
        category="movie"
        seatsAvailable={0}
        selectedSeats={[]}
        onChangeSelectedSeats={vi.fn()}
      />
    );

    expect(screen.queryAllByRole('button', { name: /available/i })).toHaveLength(0);

    rerender(
      <SeatMapPicker
        eventId="evt-large"
        category="concert"
        seatsAvailable={120}
        selectedSeats={[]}
        onChangeSelectedSeats={vi.fn()}
      />
    );

    expect(screen.getByText(/main concert stage/i)).toBeInTheDocument();
    expect(screen.getByText(/120 total available/i)).toBeInTheDocument();
  });

  it('deselects an already selected seat when clicked again', async () => {
    const user = userEvent.setup();

    function ControlledHarness() {
      const [seats, setSeats] = useState<string[]>([]);
      return (
        <SeatMapPicker
          eventId="evt-conf"
          category="conference"
          seatsAvailable={20}
          selectedSeats={seats}
          onChangeSelectedSeats={setSeats}
        />
      );
    }

    render(<ControlledHarness />);

    expect(screen.getByText(/keynote podium/i)).toBeInTheDocument();
    const firstAvailable = screen.getAllByRole('button', { name: /available/i })[0]!;
    await user.click(firstAvailable);
    expect(firstAvailable).toHaveAttribute('aria-pressed', 'true');

    await user.click(firstAvailable);
    expect(firstAvailable).toHaveAttribute('aria-pressed', 'false');
  });
});
