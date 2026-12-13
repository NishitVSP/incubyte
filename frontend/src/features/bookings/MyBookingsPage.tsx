import { Alert, Box, Button, Chip, Paper, Skeleton, Typography } from '@mui/material';
import { useState } from 'react';
import { useCancelBookingMutation, useGetMyBookingsQuery } from '../../api/bookingsApi';
import {
  formatEventDateTime,
  formatPrice,
  getApiErrorMessage,
  isEventPast
} from '../../lib/format';

export function MyBookingsPage() {
  const { data: bookings = [], isLoading, isError } = useGetMyBookingsQuery();
  const [cancelBooking, { isLoading: isCancelling }] = useCancelBookingMutation();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleCancel = async (bookingId: string, eventName: string) => {
    setErrorMsg(null);
    setNotice(null);
    try {
      await cancelBooking(bookingId).unwrap();
      setNotice(`Cancelled reservation for ${eventName}. Seats have been released.`);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to cancel booking.'));
    }
  };

  return (
    <Box className="space-y-5 sm:space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-4 sm:pb-5">
        <Typography variant="h4" component="h1" className="text-2xl font-bold sm:text-3xl">
          My Bookings
        </Typography>
        <div className="mt-2 h-0.5 w-14 bg-[#FF2E86]" />
        <Typography variant="body2" color="text.secondary" className="mt-2">
          Confirmed and cancelled reservations. Eligible tickets can be cancelled prior to event
          start.
        </Typography>
      </div>

      {errorMsg && (
        <Alert severity="error" onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}
      {notice && (
        <Alert severity="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}

      {isError && <Alert severity="error">Unable to load your bookings right now.</Alert>}

      {isLoading ? (
        <Paper className="divide-y divide-[var(--border-hairline)]">
          {[1, 2].map((row) => (
            <div key={row} className="p-4">
              <Skeleton variant="text" width="40%" height={28} />
              <Skeleton variant="text" width="60%" height={20} />
            </div>
          ))}
        </Paper>
      ) : bookings.length === 0 ? (
        <Paper className="p-8 text-center">
          <Typography variant="h6" className="font-semibold">
            No bookings yet
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mt-1">
            Reserve tickets from Upcoming Events to see them listed here.
          </Typography>
        </Paper>
      ) : (
        <Paper className="divide-y divide-[var(--border-hairline)]">
          {bookings.map((booking) => {
            const alreadyCancelled = booking.status === 'cancelled';
            const started = isEventPast(booking.event.dateTime);
            const canCancel = !alreadyCancelled && !started;

            return (
              <div
                key={booking.id}
                data-testid={`booking-row-${booking.id}`}
                className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:px-5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-[#FF2E86]">
                      {booking.event.eventCode}
                    </span>
                    <Chip
                      label={booking.status}
                      size="small"
                      color={alreadyCancelled ? 'error' : 'success'}
                      variant="outlined"
                    />
                  </div>

                  <Typography
                    variant="h6"
                    component="h2"
                    className="text-lg font-semibold sm:text-xl"
                  >
                    {booking.event.name}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    {booking.event.venue} ·{' '}
                    <span className="font-mono text-xs tabular-nums">
                      {formatEventDateTime(booking.event.dateTime)}
                    </span>
                  </Typography>

                  <Typography variant="caption" color="text.secondary" className="block font-mono">
                    Booked {formatEventDateTime(booking.bookedAt)}
                  </Typography>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                  <div className="flex items-center justify-between sm:block sm:text-right">
                    <div className="font-mono text-sm tabular-nums">
                      {booking.tickets} × {formatPrice(booking.unitPrice)}
                    </div>
                    <div className="font-mono text-base font-semibold tabular-nums">
                      {formatPrice(booking.totalPrice)}
                    </div>
                  </div>

                  <Button
                    variant="outlined"
                    color="error"
                    size="small"
                    disabled={!canCancel || isCancelling}
                    onClick={() => handleCancel(booking.id, booking.event.name)}
                    className="w-full sm:w-auto"
                    sx={{ minWidth: 96 }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            );
          })}
        </Paper>
      )}
    </Box>
  );
}
