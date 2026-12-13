import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { useEffect, useState, type FormEvent } from 'react';
import { useBookTicketsMutation } from '../../api/bookingsApi';
import { formatEventDateTime, formatPrice, getApiErrorMessage } from '../../lib/format';
import type { EventItem } from '../../types/api';

interface BookTicketsDialogProps {
  event: EventItem | null;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

export function BookTicketsDialog({ event, onClose, onSuccess }: BookTicketsDialogProps) {
  const [bookTickets, { isLoading }] = useBookTicketsMutation();
  const [tickets, setTickets] = useState<string>('1');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setTickets('1');
    setErrorMsg(null);
  }, [event?.id]);

  if (!event) return null;

  const parsedCount = Number(tickets);
  const isValidWholeCount = Number.isInteger(parsedCount) && parsedCount >= 1;
  const totalAmount = isValidWholeCount ? parsedCount * event.ticketPrice : 0;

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
      onSuccess?.(`Booked ${parsedCount} ticket(s) for ${event.name}.`);
      onClose();
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to complete booking.'));
    }
  };

  return (
    <Dialog open={Boolean(event)} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle className="font-serif text-xl font-semibold">Reserve Tickets</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <div className="border-b border-[var(--border-hairline)] pb-3">
              <Typography variant="caption" className="font-mono text-[var(--ink-muted)]">
                {event.eventCode}
              </Typography>
              <Typography variant="subtitle1" className="font-semibold">
                {event.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {event.venue} · {formatEventDateTime(event.dateTime)}
              </Typography>
            </div>

            {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--ink-muted)]">Ticket price</span>
              <span className="font-mono tabular-nums font-medium">
                {formatPrice(event.ticketPrice)}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--ink-muted)]">Seats available</span>
              <span className="font-mono tabular-nums font-medium">{event.seatsAvailable}</span>
            </div>

            <TextField
              label="Number of tickets"
              type="number"
              size="small"
              fullWidth
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
              inputProps={{ min: 1, max: event.seatsAvailable, step: 1 }}
            />

            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
              <span className="text-sm font-medium">Total due</span>
              <span className="font-mono text-lg font-semibold tabular-nums">
                {formatPrice(totalAmount)}
              </span>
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
