import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { useEffect, useState, type FormEvent } from 'react';
import { useCreateEventMutation, useUpdateEventMutation } from '../../api/eventsApi';
import { getApiErrorMessage } from '../../lib/format';
import { EVENT_CATEGORIES, type EventItem } from '../../types/api';

interface EventFormDialogProps {
  open: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSaved?: (message: string) => void;
}

function defaultFutureLocalInput(): string {
  const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}T${pad(
    future.getHours()
  )}:${pad(future.getMinutes())}`;
}

function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return defaultFutureLocalInput();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function EventFormDialog({ open, editingEvent, onClose, onSaved }: EventFormDialogProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [createEvent, { isLoading: isCreating }] = useCreateEventMutation();
  const [updateEvent, { isLoading: isUpdating }] = useUpdateEventMutation();

  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<string>('concert');
  const [dateTime, setDateTime] = useState(defaultFutureLocalInput);
  const [ticketPrice, setTicketPrice] = useState('25');
  const [seatsAvailable, setSeatsAvailable] = useState('50');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setErrorMsg(null);
    if (editingEvent) {
      setEventCode(editingEvent.eventCode);
      setName(editingEvent.name);
      setVenue(editingEvent.venue);
      setCategory(editingEvent.category);
      setDateTime(toLocalDateTimeInput(editingEvent.dateTime));
      setTicketPrice(String(editingEvent.ticketPrice));
      setSeatsAvailable(String(editingEvent.seatsAvailable));
    } else {
      setEventCode('');
      setName('');
      setVenue('');
      setCategory('concert');
      setDateTime(defaultFutureLocalInput());
      setTicketPrice('25');
      setSeatsAvailable('50');
    }
  }, [editingEvent, open]);

  const busy = isCreating || isUpdating;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const payload = {
      eventCode: eventCode.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim(),
      dateTime: new Date(dateTime).toISOString(),
      ticketPrice: Number(ticketPrice),
      seatsAvailable: Number(seatsAvailable)
    };

    try {
      if (editingEvent) {
        await updateEvent({ id: editingEvent.id, patch: payload }).unwrap();
        onSaved?.(`Updated event ${payload.name}.`);
      } else {
        await createEvent(payload).unwrap();
        onSaved?.(`Created event ${payload.name}.`);
      }
      onClose();
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to save event.'));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullScreen={isMobile} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle className="text-xl font-bold">
          {editingEvent ? 'Edit Event' : 'Create Event'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.2}>
            {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Event code"
                size="small"
                required
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="CON-2027-01"
              />
              <TextField
                label="Category"
                size="small"
                select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </TextField>
            </div>

            <TextField
              label="Event name"
              size="small"
              fullWidth
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <TextField
              label="Venue"
              size="small"
              fullWidth
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
            />

            <TextField
              label="Date & time"
              type="datetime-local"
              size="small"
              fullWidth
              required
              InputLabelProps={{ shrink: true }}
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Ticket price"
                type="number"
                size="small"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                inputProps={{ min: 0, step: '0.01' }}
              />
              <TextField
                label="Seats available"
                type="number"
                size="small"
                required
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                inputProps={{ min: 0, step: 1 }}
              />
            </div>
          </Stack>
        </DialogContent>
        <DialogActions className="px-4 py-3">
          <Button onClick={onClose} color="inherit" disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            {editingEvent ? 'Save changes' : 'Create event'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
