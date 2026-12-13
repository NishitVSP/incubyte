import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Skeleton,
  TextField,
  Typography
} from '@mui/material';
import { useMemo, useState } from 'react';
import { useGetEventsQuery, useSearchEventsQuery } from '../../api/eventsApi';
import { formatEventDateTime, formatPrice, isEventPast } from '../../lib/format';
import { EVENT_CATEGORIES, type EventItem, type EventSearchParams } from '../../types/api';
import { BookTicketsDialog } from './BookTicketsDialog';

export function EventsDashboard() {
  const [nameFilter, setNameFilter] = useState('');
  const [venueFilter, setVenueFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const searchParams = useMemo<EventSearchParams>(() => {
    const params: EventSearchParams = {};
    if (nameFilter.trim()) params.name = nameFilter.trim();
    if (venueFilter.trim()) params.venue = venueFilter.trim();
    if (categoryFilter) params.category = categoryFilter;
    if (fromDate) params.from = new Date(`${fromDate}T00:00:00`).toISOString();
    if (toDate) params.to = new Date(`${toDate}T23:59:59`).toISOString();
    if (minPrice !== '') params.minPrice = Number(minPrice);
    if (maxPrice !== '') params.maxPrice = Number(maxPrice);
    return params;
  }, [nameFilter, venueFilter, categoryFilter, fromDate, toDate, minPrice, maxPrice]);

  const hasActiveFilter = Object.keys(searchParams).length > 0;

  const allQuery = useGetEventsQuery(undefined, { skip: hasActiveFilter });
  const searchQuery = useSearchEventsQuery(searchParams, { skip: !hasActiveFilter });

  const activeQuery = hasActiveFilter ? searchQuery : allQuery;
  const events = activeQuery.data ?? [];

  const totalSeatsOpen = events.reduce((sum, ev) => sum + ev.seatsAvailable, 0);

  const handleResetFilters = () => {
    setNameFilter('');
    setVenueFilter('');
    setCategoryFilter('');
    setFromDate('');
    setToDate('');
    setMinPrice('');
    setMaxPrice('');
  };

  return (
    <Box className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end">
        <div>
          <Typography variant="h3" component="h1" className="text-3xl font-semibold">
            Upcoming Events
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mt-1">
            Live box-office schedule. Seat availability updates automatically across open sessions.
          </Typography>
        </div>

        <div className="flex items-center gap-6 font-mono text-xs tabular-nums">
          <div>
            <span className="block text-[var(--ink-muted)]">LISTED</span>
            <span className="text-base font-semibold">{events.length}</span>
          </div>
          <div className="h-7 w-px bg-[var(--border-hairline)]" />
          <div>
            <span className="block text-[var(--ink-muted)]">SEATS OPEN</span>
            <span className="text-base font-semibold">{totalSeatsOpen}</span>
          </div>
        </div>
      </div>

      {notice && (
        <Alert severity="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}

      <Paper className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TextField
            label="Event name"
            size="small"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            placeholder="Search title..."
          />
          <TextField
            label="Venue"
            size="small"
            value={venueFilter}
            onChange={(e) => setVenueFilter(e.target.value)}
            placeholder="Filter venue..."
          />
          <TextField
            label="Category"
            size="small"
            select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <MenuItem value="">All categories</MenuItem>
            {EVENT_CATEGORIES.map((cat) => (
              <MenuItem key={cat} value={cat}>
                {cat}
              </MenuItem>
            ))}
          </TextField>
          <div className="grid grid-cols-2 gap-2">
            <TextField
              label="Min $"
              type="number"
              size="small"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              inputProps={{ min: 0, step: '0.01' }}
            />
            <TextField
              label="Max $"
              type="number"
              size="small"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              inputProps={{ min: 0, step: '0.01' }}
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <TextField
              label="From date"
              type="date"
              size="small"
              InputLabelProps={{ shrink: true }}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <TextField
              label="To date"
              type="date"
              size="small"
              InputLabelProps={{ shrink: true }}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          {hasActiveFilter && (
            <Button size="small" variant="outlined" color="inherit" onClick={handleResetFilters}>
              Clear filters
            </Button>
          )}
        </div>
      </Paper>

      {activeQuery.isError && (
        <Alert severity="error">
          Unable to load events. Check that the backend API is running.
        </Alert>
      )}

      {activeQuery.isLoading ? (
        <Paper className="divide-y divide-[var(--border-hairline)]">
          {[1, 2, 3].map((row) => (
            <div key={row} className="p-4">
              <Skeleton variant="text" width="45%" height={28} />
              <Skeleton variant="text" width="70%" height={20} />
            </div>
          ))}
        </Paper>
      ) : events.length === 0 ? (
        <Paper className="p-8 text-center">
          <Typography variant="h6" className="font-serif">
            No matching upcoming events
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mt-1">
            {hasActiveFilter
              ? 'Try clearing or widening your search filters.'
              : 'No upcoming events are scheduled right now.'}
          </Typography>
        </Paper>
      ) : (
        <Paper className="divide-y divide-[var(--border-hairline)]">
          {events.map((event) => {
            const past = isEventPast(event.dateTime);
            const soldOut = event.seatsAvailable <= 0;
            const disabled = past || soldOut;
            const buttonLabel = past ? 'Started' : soldOut ? 'Sold Out' : 'Book';

            return (
              <div
                key={event.id}
                data-testid={`event-row-${event.id}`}
                className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[var(--bg-subtle)]/40 sm:flex-row sm:items-center sm:px-5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-medium text-[var(--ink-muted)]">
                      {event.eventCode}
                    </span>
                    <Chip label={event.category} size="small" variant="outlined" />
                  </div>

                  <Typography
                    variant="h6"
                    component="h2"
                    className="font-serif text-xl font-medium"
                  >
                    {event.name}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    {event.venue} ·{' '}
                    <span className="font-mono text-xs tabular-nums">
                      {formatEventDateTime(event.dateTime)}
                    </span>
                  </Typography>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <div className="font-mono text-base font-semibold tabular-nums">
                      {formatPrice(event.ticketPrice)}
                    </div>
                    <div
                      className={`font-mono text-xs tabular-nums ${
                        soldOut
                          ? 'text-red-700 dark:text-red-400'
                          : event.seatsAvailable <= 10
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {soldOut ? '0 seats left' : `${event.seatsAvailable} seats left`}
                    </div>
                  </div>

                  <Button
                    variant="contained"
                    size="small"
                    disabled={disabled}
                    onClick={() => setSelectedEvent(event)}
                    sx={{ minWidth: 96 }}
                  >
                    {buttonLabel}
                  </Button>
                </div>
              </div>
            );
          })}
        </Paper>
      )}

      <BookTicketsDialog
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onSuccess={(msg) => setNotice(msg)}
      />
    </Box>
  );
}
