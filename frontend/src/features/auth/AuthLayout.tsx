import { Box, Paper, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Logo } from '../../components/Logo';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <Box className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-8">
      <Box className="w-full max-w-md">
        <div className="mb-6 border-b border-[var(--border-hairline)] pb-4">
          <RouterLink to="/" className="no-underline">
            <Logo />
          </RouterLink>
          <div className="mt-3 h-0.5 w-14 bg-[#FF2E86]" />
          <Typography variant="body2" color="text.secondary" className="mt-2">
            Live box-office schedule, interactive seat maps, and instant bookings.
          </Typography>
        </div>

        <Paper className="p-5 sm:p-7">
          <Typography variant="h5" component="h1" className="mb-1 text-2xl font-bold">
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
