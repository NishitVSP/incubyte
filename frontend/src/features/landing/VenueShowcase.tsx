import { Button, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { Reveal } from '../../components/Reveal';
import { SeatMapPicker } from '../events/SeatMapPicker';

const SHOWCASE_VENUES = [
  {
    key: 'movie',
    label: 'Cinema Screen',
    eventId: 'preview-movie',
    category: 'movie',
    seatsAvailable: 34,
    price: 16.5,
    description: 'Curved cinema screen arc with staggered armchair rows and center aisle.'
  },
  {
    key: 'sports',
    label: 'Sports Oval',
    eventId: 'preview-sports',
    category: 'sports',
    seatsAvailable: 48,
    price: 42,
    description: 'Interactive stadium oval with pitch view and switchable pavilion stands.'
  },
  {
    key: 'comedy',
    label: 'Comedy Club',
    eventId: 'preview-comedy',
    category: 'comedy',
    seatsAvailable: 22,
    price: 14,
    description: 'Intimate mic stage with Front Cabaret tables and Club Gallery rows.'
  },
  {
    key: 'concert',
    label: 'Concert Stage',
    eventId: 'preview-concert',
    category: 'concert',
    seatsAvailable: 44,
    price: 24.99,
    description: 'Main stage + speaker stacks with Fan Pit and Lower Bowl tiers.'
  }
];

export function VenueShowcase() {
  const [searchParams] = useSearchParams();
  const [selectedKey, setSelectedKey] = useState('movie');
  const [selectedSeats, setSelectedSeats] = useState<string[]>(['C-4', 'C-5']);

  useEffect(() => {
    const venueParam = searchParams.get('venue');
    if (venueParam && SHOWCASE_VENUES.some((v) => v.key === venueParam)) {
      setSelectedKey(venueParam);
      setSelectedSeats([]);
      const el = document.getElementById('venue-showcase');
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [searchParams]);

  const current = SHOWCASE_VENUES.find((v) => v.key === selectedKey) ?? SHOWCASE_VENUES[0]!;

  const handleSelectVenue = (key: string) => {
    setSelectedKey(key);
    setSelectedSeats([]);
  };

  return (
    <section id="venue-showcase" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <Reveal>
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end">
          <div>
            <Typography variant="h4" component="h2" className="text-2xl font-bold sm:text-3xl">
              Pictorial Seat Maps Built Per Venue
            </Typography>
            <div className="mt-2 h-0.5 w-14 bg-[#FF2E86]" />
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              Tap seats below to preview how EventDesk adapts to movies, cricket stadiums, comedy
              rooms, and live concerts.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SHOWCASE_VENUES.map((venue) => {
              const active = venue.key === selectedKey;
              return (
                <Button
                  key={venue.key}
                  size="small"
                  variant={active ? 'contained' : 'outlined'}
                  color={active ? 'primary' : 'inherit'}
                  onClick={() => handleSelectVenue(venue.key)}
                >
                  {venue.label}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <SeatMapPicker
              eventId={current.eventId}
              category={current.category}
              seatsAvailable={current.seatsAvailable}
              selectedSeats={selectedSeats}
              onChangeSelectedSeats={setSelectedSeats}
            />
          </div>

          <div
            className="flex flex-col justify-between border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-4"
            style={{ borderRadius: '3px' }}
          >
            <div className="space-y-4">
              <div>
                <div className="font-mono text-xs uppercase text-[#FF2E86]">{current.category}</div>
                <h3 className="mt-1 text-xl font-bold text-[var(--ink-primary)]">
                  {current.label}
                </h3>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">{current.description}</p>
              </div>

              <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--ink-muted)]">SELECTED SEATS</span>
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--ink-muted)]">UNIT PRICE</span>
                  <span className="tabular-nums">${current.price.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#FF2E86]">
                  <span>PREVIEW TOTAL</span>
                  <span className="tabular-nums">
                    ${(selectedSeats.length * current.price).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <Button
              component={RouterLink}
              to="/events"
              variant="contained"
              fullWidth
              className="mt-6"
            >
              Book live tickets →
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
