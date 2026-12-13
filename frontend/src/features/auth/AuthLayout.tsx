import { Box, Paper, Typography } from '@mui/material';
import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <Box className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-10">
      <Box className="w-full max-w-md">
        <div className="mb-6 border-b border-[var(--border-hairline)] pb-4">
          <Typography
            variant="h5"
            className="font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)]"
          >
            EventDesk
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mt-1">
            Box office schedule, live seat ledger, and ticket reservations.
          </Typography>
        </div>

        <Paper className="p-6 sm:p-7">
          <Typography variant="h4" component="h1" className="mb-1 text-2xl font-medium">
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mb-5">
            {subtitle}
          </Typography>
          {children}
        </Paper>
      </Box>
    </Box>
  );
}
