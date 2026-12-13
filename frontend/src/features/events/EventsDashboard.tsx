import FilterListIcon from '@mui/icons-material/FilterList';
import {
  Alert,
  Box,
  Button,
  Chip,
  Collapse,
  MenuItem,
  Paper,
  Skeleton,
  TextField,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { useMemo, useState } from 'react';
import { useGetEventsQuery, useSearchEventsQuery } from '../../api/eventsApi';
import { formatEventDateTime, formatPrice, isEventPast } from '../../lib/format';
import { EVENT_CATEGORIES, type EventItem, type EventSearchParams } from '../../types/api';
import { BookTicketsDialog } from './BookTicketsDialog';

export function EventsDashboard() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [filtersOpen, setFiltersOpen] = useState(false);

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
    <Box className="space-y-5 sm:space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-end sm:pb-5">
        <div>
          <Typography variant="h4" component="h1" className="text-2xl font-bold sm:text-3xl">
            Upcoming Events
          </Typography>
          <div className="mt-2 h-0.5 w-14 bg-[#FF2E86]" />
          <Typography variant="body2" color="text.secondary" className="mt-2">
            Pick an event to view its live seating layout and reserve tickets.
          </Typography>
        </div>

        <div className="flex items-center justify-between gap-6 font-mono text-xs tabular-nums sm:justify-end">
          <div className="flex items-center gap-6">
            <div>
              <span className="block text-[var(--ink-muted)]">LISTED</span>
              <span className="text-base font-semibold">{events.length}</span>
            </div>
            <div className="h-7 w-px bg-[var(--border-hairline)]" />
            <div>
              <span className="block text-[var(--ink-muted)]">SEATS OPEN</span>
              <span className="text-base font-semibold text-[#FF2E86]">{totalSeatsOpen}</span>
            </div>
          </div>

          {isMobile && (
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<FilterListIcon />}
              onClick={() => setFiltersOpen((prev) => !prev)}
            >
              {filtersOpen ? 'Hide' : 'Filters'}
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <Alert severity="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}

      <Collapse in={!isMobile || filtersOpen}>
        <Paper className="p-3.5 sm:p-4">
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
            <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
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
      </Collapse>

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
          <Typography variant="h6" className="font-semibold">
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
                className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[var(--bg-subtle)]/50 sm:flex-row sm:items-center sm:px-5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-medium text-[#FF2E86]">
                      {event.eventCode}
                    </span>
                    <Chip label={event.category} size="small" variant="outlined" />
                  </div>

                  <Typography
                    variant="h6"
                    component="h2"
                    className="text-lg font-semibold sm:text-xl"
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

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                  <div className="flex items-center justify-between sm:block sm:text-right">
                    <div className="font-mono text-base font-semibold tabular-nums">
                      {formatPrice(event.ticketPrice)}
                    </div>
                    <div
                      className={`font-mono text-xs tabular-nums ${
                        soldOut
                          ? 'text-rose-400'
                          : event.seatsAvailable <= 10
                            ? 'text-amber-400'
                            : 'text-emerald-400'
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
                    className="w-full sm:w-auto"
                    sx={{ minWidth: 104 }}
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
