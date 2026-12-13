export type LogLevel = 'info' | 'warn' | 'error';

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  [key: string]: unknown;
}

/**
 * Writes structured JSON logs to stdout/stderr, staying quiet during Jest runs unless errors occur.
 */
export const logger = {
  info(message: string, meta: Record<string, unknown> = {}): void {
    if (process.env.NODE_ENV === 'test') return;
    const entry: LogEntry = {
      level: 'info',
      message,
      timestamp: new Date().toISOString(),
      ...meta
    };
    console.log(JSON.stringify(entry));
  },

  warn(message: string, meta: Record<string, unknown> = {}): void {
    if (process.env.NODE_ENV === 'test') return;
    const entry: LogEntry = {
      level: 'warn',
      message,
      timestamp: new Date().toISOString(),
      ...meta
    };
    console.warn(JSON.stringify(entry));
  },

  error(message: string, meta: Record<string, unknown> = {}): void {
    if (process.env.NODE_ENV === 'test') return;
    const entry: LogEntry = {
      level: 'error',
      message,
      timestamp: new Date().toISOString(),
      ...meta
    };
    console.error(JSON.stringify(entry));
  }
};
