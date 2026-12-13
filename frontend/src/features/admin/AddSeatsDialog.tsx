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
import { useAddSeatsMutation } from '../../api/eventsApi';
import { getApiErrorMessage } from '../../lib/format';
import type { EventItem } from '../../types/api';

interface AddSeatsDialogProps {
  event: EventItem | null;
  onClose: () => void;
  onAdded?: (message: string) => void;
}

export function AddSeatsDialog({ event, onClose, onAdded }: AddSeatsDialogProps) {
  const [addSeats, { isLoading }] = useAddSeatsMutation();
  const [seats, setSeats] = useState('25');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSeats('25');
    setErrorMsg(null);
  }, [event?.id]);

  if (!event) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = Number(seats);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setErrorMsg('Seats to add must be a whole number of at least 1.');
      return;
    }

    try {
      await addSeats({ id: event.id, seats: parsed }).unwrap();
      onAdded?.(`Added ${parsed} seat(s) to ${event.name}.`);
      onClose();
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to add seats.'));
    }
  };

  return (
    <Dialog open={Boolean(event)} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle className="font-serif text-xl font-semibold">Add Seats</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              {event.eventCode} — {event.name} (currently{' '}
              <span className="font-mono tabular-nums">{event.seatsAvailable}</span> seats)
            </Typography>
            {errorMsg && <Alert severity="error">{errorMsg}</Alert>}
            <TextField
              label="Seats to add"
              type="number"
              size="small"
              fullWidth
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              inputProps={{ min: 1, step: 1 }}
            />
          </Stack>
        </DialogContent>
        <DialogActions className="px-4 py-3">
          <Button onClick={onClose} color="inherit" disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isLoading}>
            {isLoading ? 'Updating...' : 'Add seats'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
