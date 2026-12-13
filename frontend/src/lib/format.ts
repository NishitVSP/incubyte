/**
 * Formats a numeric currency value with fixed 2-decimal precision.
 */
export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/**
 * Formats an ISO timestamp for ledger and schedule displays.
 */
export function formatEventDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

/**
 * Checks whether an ISO event timestamp has already passed.
 */
export function isEventPast(iso: string, nowMs: number = Date.now()): boolean {
  const ts = new Date(iso).getTime();
  return !Number.isNaN(ts) && ts <= nowMs;
}

/**
 * Extracts a human-readable error message from an RTK Query or standard Error object.
 */
export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (typeof err === 'object' && err !== null) {
    if ('data' in err) {
      const data = (err as { data?: { error?: { message?: string }; message?: string } }).data;
      if (data?.error?.message) return data.error.message;
      if (data?.message) return data.message;
    }
    if ('message' in err && typeof (err as { message?: unknown }).message === 'string') {
      return (err as { message: string }).message;
    }
  }
  return fallback;
}
