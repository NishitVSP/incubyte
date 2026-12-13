import { Button, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useAppSelector } from '../../store/hooks';

interface PreviewTab {
  id: string;
  label: string;
  code: string;
  venue: string;
  price: string;
  baseSeats: number;
  occupiedIndices: number[];
}

const PREVIEW_TABS: PreviewTab[] = [
  {
    id: 'movie',
    label: 'IMAX 70mm',
    code: 'MOV-2027-05',
    venue: 'PVR Director’s Cut · Screen 02',
    price: '$16.50',
    baseSeats: 34,
    occupiedIndices: [2, 3, 7, 11, 12, 18, 22]
  },
  {
    id: 'sports',
    label: 'T20 Qualifier',
    code: 'SPT-2027-07',
    venue: 'Narendra Modi Stadium · East Stand',
    price: '$42.00',
    baseSeats: 48,
    occupiedIndices: [0, 4, 5, 9, 14, 15, 20, 21]
  },
  {
    id: 'comedy',
    label: 'Comedy Special',
    code: 'COM-2027-06',
    venue: 'The Habitat · Front Cabaret',
    price: '$14.00',
    baseSeats: 22,
    occupiedIndices: [1, 6, 8, 13, 17, 19]
  },
  {
    id: 'concert',
    label: 'Midnight Brass',
    code: 'CON-2027-01',
    venue: 'Symphony Pavilion · Fan Pit',
    price: '$24.99',
    baseSeats: 120,
    occupiedIndices: [3, 4, 10, 11, 16, 23]
  }
];

export function HeroSection() {
  const user = useAppSelector((state) => state.auth.user);
  const [activeTabId, setActiveTabId] = useState<string>('movie');
  const [pulseIndex, setPulseIndex] = useState<number>(8);
  const [seatOffset, setSeatOffset] = useState<number>(0);

  const activeTab = PREVIEW_TABS.find((t) => t.id === activeTabId) ?? PREVIEW_TABS[0]!;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPulseIndex((prev) => (prev + 5) % 24);
      setSeatOffset((prev) => (prev === 0 ? -2 : prev === -2 ? -1 : 0));
    }, 2400);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <div
            className="inline-flex items-center gap-2 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--ink-muted)]"
            style={{ borderRadius: '2px' }}
          >
            <span
              className="h-2 w-2 bg-[#FF2E86] animate-pink-pulse"
              style={{ borderRadius: '2px' }}
            />
            REAL-TIME SOCKET.IO BOX OFFICE
          </div>

          <Typography
            variant="h1"
            component="h1"
            className="text-4xl font-bold leading-[1.06] tracking-tight text-[var(--ink-primary)] sm:text-5xl"
          >
            Every seat live.
            <br />
            <span className="text-[#FF2E86]">Zero double-booking.</span>
          </Typography>

          <div className="relative h-0.5 w-full max-w-md overflow-hidden bg-[var(--border-hairline)]">
            <div className="animate-scan-sweep h-full w-24 bg-[#FF2E86]" />
          </div>

          <p className="max-w-lg text-base leading-relaxed text-[var(--ink-muted)]">
            Pick your exact seats on custom pictorial maps for movies, sports stadiums, comedy
            clubs, and concerts — backed by PostgreSQL row locks and instant WebSocket updates.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {user ? (
              <Button component={RouterLink} to="/events" variant="contained" size="large">
                Browse Upcoming Events
              </Button>
            ) : (
              <>
                <Button component={RouterLink} to="/signup" variant="contained" size="large">
                  Get started free
                </Button>
                <Button
                  component={RouterLink}
                  to="/login"
                  variant="outlined"
                  color="inherit"
                  size="large"
                >
                  Sign in
                </Button>
              </>
            )}
            <Button
              component="a"
              href="#venue-showcase"
              variant="text"
              color="inherit"
              size="large"
            >
              Try live seat maps →
            </Button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div
            className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
            style={{ borderRadius: '3px' }}
          >
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {PREVIEW_TABS.map((tab) => {
                const selected = tab.id === activeTab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTabId(tab.id)}
                    className={`border px-2.5 py-2 text-left font-sans text-xs font-medium transition-colors ${
                      selected
                        ? 'border-b-2 border-b-[#FF2E86] border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                        : 'border-[var(--border-hairline)] bg-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                    style={{ borderRadius: '2px' }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <div className="font-mono text-xs text-[#FF2E86]">{activeTab.code}</div>
                <div className="mt-0.5 text-sm text-[var(--ink-muted)]">{activeTab.venue}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-3xl font-bold tracking-tight text-[var(--ink-primary)] tabular-nums sm:text-4xl">
                  {activeTab.baseSeats + seatOffset}
                </div>
                <div className="font-mono text-[11px] uppercase text-[var(--ink-muted)]">
                  seats open · {activeTab.price}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px] text-[var(--ink-muted)]">
                <span>LIVE SEAT MATRIX</span>
                <span className="text-[#FF2E86]">SYNCED VIA SOCKET.IO</span>
              </div>

              <div className="grid grid-cols-8 gap-1.5 pt-1">
                {Array.from({ length: 24 }, (_, idx) => {
                  const isReserved = activeTab.occupiedIndices.includes(idx);
                  const isHot = !isReserved && idx === pulseIndex;
                  return (
                    <div
                      key={idx}
                      className={`h-6 border transition-all duration-500 ${
                        isHot
                          ? 'border-[#FF7EB6] bg-[#FF2E86] scale-105'
                          : isReserved
                            ? 'border-[#544A4F] bg-[#E8E2E5]'
                            : 'border-[#3B3337] bg-[#1F1A1C]'
                      }`}
                      style={{ borderRadius: '2px' }}
                      title={isHot ? 'Just selected live' : isReserved ? 'Reserved' : 'Available'}
                    />
                  );
                })}
              </div>
            </div>

            <p className="mt-4 border-t border-[var(--border-hairline)] pt-3 font-mono text-[11px] text-[var(--ink-muted)]">
              Seat state broadcasts instantly across connected clients whenever tickets are booked
              or cancelled.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
