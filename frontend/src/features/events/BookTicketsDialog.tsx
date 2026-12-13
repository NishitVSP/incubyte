import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useBookTicketsMutation } from '../../api/bookingsApi';
import { formatEventDateTime, formatPrice, getApiErrorMessage } from '../../lib/format';
import type { EventItem } from '../../types/api';
import { SeatMapPicker } from './SeatMapPicker';
import { buildVenueLayout, getAvailableSeatIds } from './seatMapLayout';

interface BookTicketsDialogProps {
  event: EventItem | null;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

export function BookTicketsDialog({ event, onClose, onSuccess }: BookTicketsDialogProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [bookTickets, { isLoading }] = useBookTicketsMutation();

  const [tickets, setTickets] = useState<string>('1');
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const layout = useMemo(
    () => (event ? buildVenueLayout(event.id, event.category, event.seatsAvailable) : null),
    [event]
  );

  useEffect(() => {
    setErrorMsg(null);
    if (event && layout) {
      const available = getAvailableSeatIds(layout);
      const initial = available.slice(0, Math.min(1, event.seatsAvailable));
      setSelectedSeats(initial);
      setTickets(initial.length > 0 ? String(initial.length) : '1');
    } else {
      setSelectedSeats([]);
      setTickets('1');
    }
  }, [event, layout]);

  if (!event) return null;

  const parsedCount = Number(tickets);
  const isValidWholeCount = Number.isInteger(parsedCount) && parsedCount >= 1;
  const totalAmount = isValidWholeCount ? parsedCount * event.ticketPrice : 0;

  const handleMapSelectionChange = (nextSeats: string[]) => {
    setSelectedSeats(nextSeats);
    setTickets(String(nextSeats.length));
  };

  const handleTicketInputChange = (raw: string) => {
    setTickets(raw);
    const num = Number(raw);
    if (layout && Number.isInteger(num) && num >= 0) {
      const available = getAvailableSeatIds(layout);
      setSelectedSeats(available.slice(0, Math.min(num, available.length)));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isValidWholeCount) {
      setErrorMsg('Number of tickets must be a whole number of at least 1.');
      return;
    }
    if (parsedCount > event.seatsAvailable) {
      setErrorMsg(`Only ${event.seatsAvailable} seat(s) are currently available.`);
      return;
    }

    try {
      await bookTickets({ eventId: event.id, tickets: parsedCount }).unwrap();
      const seatLabel = selectedSeats.length > 0 ? ` (${selectedSeats.join(', ')})` : '';
      onSuccess?.(`Booked ${parsedCount} ticket(s)${seatLabel} for ${event.name}.`);
      onClose();
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to complete booking.'));
    }
  };

  return (
    <Dialog open={Boolean(event)} onClose={onClose} fullScreen={isMobile} fullWidth maxWidth="md">
      <form onSubmit={handleSubmit} noValidate className="flex h-full flex-col">
        <DialogTitle className="flex flex-wrap items-center justify-between gap-2 font-sans text-lg font-bold">
          <span>Select Seats &amp; Book</span>
          <Chip label={event.category} size="small" color="primary" variant="outlined" />
        </DialogTitle>

        <DialogContent dividers className="space-y-4">
          <div className="flex flex-col justify-between gap-2 border-b border-[var(--border-hairline)] pb-3 sm:flex-row sm:items-center">
            <div>
              <Typography variant="caption" className="font-mono text-[var(--ink-muted)]">
                {event.eventCode}
              </Typography>
              <Typography variant="subtitle1" className="font-bold">
                {event.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {event.venue} · {formatEventDateTime(event.dateTime)}
              </Typography>
            </div>
            <div className="text-left sm:text-right">
              <div className="font-mono text-sm font-semibold tabular-nums">
                {formatPrice(event.ticketPrice)} / seat
              </div>
              <div className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                {event.seatsAvailable} seats available
              </div>
            </div>
          </div>

          {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

          <SeatMapPicker
            eventId={event.id}
            category={event.category}
            seatsAvailable={event.seatsAvailable}
            selectedSeats={selectedSeats}
            onChangeSelectedSeats={handleMapSelectionChange}
          />

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            justifyContent="space-between"
            className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3"
            style={{ borderRadius: '3px' }}
          >
            <div className="flex-1 space-y-1">
              <div className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                Selected seats
              </div>
              <div className="font-mono text-sm font-medium">
                {selectedSeats.length > 0
                  ? selectedSeats.join(', ')
                  : 'Tap seats above or enter count'}
              </div>
            </div>

            <TextField
              label="Number of tickets"
              type="number"
              size="small"
              value={tickets}
              onChange={(e) => handleTicketInputChange(e.target.value)}
              inputProps={{ min: 1, max: event.seatsAvailable, step: 1 }}
              sx={{ width: { xs: '100%', sm: 160 } }}
            />

            <div className="text-left sm:text-right">
              <div className="font-mono text-xs uppercase text-[var(--ink-muted)]">Total due</div>
              <div className="font-mono text-xl font-bold text-[#FF2E86] tabular-nums">
                {formatPrice(totalAmount)}
              </div>
            </div>
          </Stack>
        </DialogContent>

        <DialogActions className="px-4 py-3">
          <Button onClick={onClose} color="inherit" disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isLoading}>
            {isLoading ? 'Booking...' : 'Confirm booking'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
