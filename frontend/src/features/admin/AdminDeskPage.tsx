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
    <Box className="space-y-5 sm:space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-end sm:pb-5">
        <div>
          <Typography variant="h4" component="h1" className="text-2xl font-bold sm:text-3xl">
            Admin Events Desk
          </Typography>
          <div className="mt-2 h-0.5 w-14 bg-[#FF2E86]" />
          <Typography variant="body2" color="text.secondary" className="mt-2">
            Create, edit, or remove events and release additional seating capacity.
          </Typography>
        </div>

        <Button
          variant="contained"
          className="w-full sm:w-auto"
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
        <>
          {/* Mobile card-row list */}
          <Paper className="divide-y divide-[var(--border-hairline)] md:hidden">
            {events.length === 0 ? (
              <div className="p-6 text-center text-sm text-[var(--ink-muted)]">
                No events created yet.
              </div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#FF2E86]">{ev.eventCode}</span>
                    <Chip label={ev.category} size="small" variant="outlined" />
                  </div>
                  <div>
                    <div className="font-semibold">{ev.name}</div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      {ev.venue} · {formatEventDateTime(ev.dateTime)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                    <span>{formatPrice(ev.ticketPrice)}</span>
                    <span>{ev.seatsAvailable} seats</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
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
                </div>
              ))
            )}
          </Paper>

          {/* Desktop dense ledger table */}
          <TableContainer component={Paper} className="hidden md:block">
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
                      <TableCell className="font-mono text-xs text-[#FF2E86]">
                        {ev.eventCode}
                      </TableCell>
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
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => setSeatsTarget(ev)}
                          >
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
        </>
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
