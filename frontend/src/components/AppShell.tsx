import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import {
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Tooltip
} from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveUpdates } from '../sockets/useLiveUpdates';
import { logout } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { toggleTheme } from '../store/themeSlice';
import { Footer } from './Footer';
import { Logo } from './Logo';

const NAV_ITEMS = [
  { label: 'Upcoming Events', path: '/events' },
  { label: 'My Bookings', path: '/bookings' }
];

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const mode = useAppSelector((state) => state.theme.mode);
  const socketStatus = useLiveUpdates();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navLinks =
    user?.role === 'admin' ? [...NAV_ITEMS, { label: 'Admin Desk', path: '/admin' }] : NAV_ITEMS;

  const handleLogout = () => {
    setDrawerOpen(false);
    dispatch(logout());
    navigate('/login');
  };

  return (
    <Box className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-6">
            <IconButton
              size="small"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden"
              sx={{
                display: { xs: 'inline-flex', md: 'none' },
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '3px'
              }}
            >
              <MenuIcon fontSize="small" />
            </IconButton>

            <RouterLink to="/" className="no-underline">
              <Logo />
            </RouterLink>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
              {navLinks.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <Button
                    key={item.path}
                    component={RouterLink}
                    to={item.path}
                    size="small"
                    variant={active ? 'contained' : 'text'}
                    color={active ? 'primary' : 'inherit'}
                    sx={{
                      fontWeight: active ? 600 : 500,
                      color: active ? '#FFFFFF' : 'text.secondary'
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span
              className="inline-flex items-center gap-1.5 border border-[var(--border-hairline)] px-2 py-0.5 font-mono text-xs"
              style={{ borderRadius: '2px' }}
              title="Real-time WebSocket status"
            >
              <span
                className={`h-1.5 w-1.5 ${
                  socketStatus === 'live'
                    ? 'bg-[#FF2E86]'
                    : socketStatus === 'connecting'
                      ? 'bg-amber-500'
                      : 'bg-zinc-500'
                }`}
                style={{ borderRadius: '2px' }}
              />
              {socketStatus === 'live'
                ? 'LIVE'
                : socketStatus === 'connecting'
                  ? 'SYNC'
                  : 'OFFLINE'}
            </span>

            {user && (
              <div className="hidden items-center gap-2 sm:flex">
                <span className="text-sm font-medium text-[var(--ink-primary)]">{user.name}</span>
                <Chip
                  label={user.role}
                  size="small"
                  color={user.role === 'admin' ? 'primary' : 'default'}
                  variant="outlined"
                />
              </div>
            )}

            <Tooltip title={mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}>
              <IconButton
                size="small"
                onClick={() => dispatch(toggleTheme())}
                aria-label="Toggle color theme"
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '3px' }}
              >
                {mode === 'light' ? (
                  <DarkModeOutlinedIcon fontSize="small" />
                ) : (
                  <LightModeOutlinedIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>

            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={handleLogout}
              sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{ sx: { width: 260, p: 2, borderRadius: 0 } }}
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <Logo />
          {user && (
            <Chip
              label={user.role}
              size="small"
              color={user.role === 'admin' ? 'primary' : 'default'}
              variant="outlined"
            />
          )}
        </div>
        {user && (
          <div className="mb-3 px-2 text-xs text-[var(--ink-muted)]">
            Signed in as <span className="font-medium text-[var(--ink-primary)]">{user.name}</span>
          </div>
        )}
        <List disablePadding className="space-y-1">
          {navLinks.map((item) => {
            const active = location.pathname === item.path;
            return (
              <ListItemButton
                key={item.path}
                component={RouterLink}
                to={item.path}
                selected={active}
                onClick={() => setDrawerOpen(false)}
                sx={{ borderRadius: '3px' }}
              >
                <ListItemText primary={item.label} />
              </ListItemButton>
            );
          })}
        </List>
        <div className="mt-auto border-t border-[var(--border-hairline)] pt-3">
          <Button fullWidth variant="outlined" color="inherit" onClick={handleLogout}>
            Sign out
          </Button>
        </div>
      </Drawer>

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 sm:px-6 sm:py-8">
        <Outlet />
      </main>
      <Footer />
    </Box>
  );
}
