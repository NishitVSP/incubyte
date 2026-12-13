import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import { useState } from 'react';
import { useDeleteEventMutation, useGetEventsQuery } from '../../api/eventsApi';
import { formatEventDateTime, formatPrice, getApiErrorMessage } from '../../lib/format';
import type { EventItem } from '../../types/api';
import { AddSeatsDialog } from './AddSeatsDialog';
import { EventFormDialog } from './EventFormDialog';

export function AdminDeskPage() {
  const { data: events = [], isLoading, isError } = useGetEventsQuery({ includePast: true });
  const [deleteEvent, { isLoading: isDeleting }] = useDeleteEventMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDelete = async (event: EventItem) => {
    setErrorMsg(null);
    setNotice(null);
    try {
      await deleteEvent(event.id).unwrap();
      setNotice(`Deleted event ${event.name}.`);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to delete event.'));
    }
  };

  return (
    <Box className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end">
        <div>
          <Typography variant="h3" component="h1" className="text-3xl font-semibold">
            Admin Events Desk
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mt-1">
            Create, edit, or remove events and release additional seating capacity.
          </Typography>
        </div>

        <Button
          variant="contained"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
        >
          New Event
        </Button>
      </div>

      {notice && (
        <Alert severity="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {errorMsg && (
        <Alert severity="error" onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}
      {isError && <Alert severity="error">Unable to load admin event list.</Alert>}

      {isLoading ? (
        <Paper className="p-4">
          <Skeleton variant="rectangular" height={160} />
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Code</TableCell>
                <TableCell>Event</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Date &amp; Time</TableCell>
                <TableCell align="right">Price</TableCell>
                <TableCell align="right">Seats</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {events.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" className="py-8 text-[var(--ink-muted)]">
                    No events created yet. Click &ldquo;New Event&rdquo; to publish one.
                  </TableCell>
                </TableRow>
              ) : (
                events.map((ev) => (
                  <TableRow key={ev.id} data-testid={`admin-event-row-${ev.id}`} hover>
                    <TableCell className="font-mono text-xs">{ev.eventCode}</TableCell>
                    <TableCell>
                      <div className="font-medium">{ev.name}</div>
                      <div className="text-xs text-[var(--ink-muted)]">{ev.venue}</div>
                    </TableCell>
                    <TableCell>
                      <Chip label={ev.category} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {formatEventDateTime(ev.dateTime)}
                    </TableCell>
                    <TableCell align="right" className="font-mono tabular-nums">
                      {formatPrice(ev.ticketPrice)}
                    </TableCell>
                    <TableCell align="right" className="font-mono tabular-nums">
                      {ev.seatsAvailable}
                    </TableCell>
                    <TableCell align="right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="small" variant="outlined" onClick={() => setSeatsTarget(ev)}>
                          + Seats
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="inherit"
                          onClick={() => {
                            setEditingEvent(ev);
                            setFormOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          disabled={isDeleting}
                          onClick={() => handleDelete(ev)}
                        >
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <EventFormDialog
        open={formOpen}
        editingEvent={editingEvent}
        onClose={() => setFormOpen(false)}
        onSaved={(msg) => setNotice(msg)}
      />

      <AddSeatsDialog
        event={seatsTarget}
        onClose={() => setSeatsTarget(null)}
        onAdded={(msg) => setNotice(msg)}
      />
    </Box>
  );
}
