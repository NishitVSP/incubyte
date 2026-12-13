import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import { Box, Button, Chip, IconButton, Tooltip } from '@mui/material';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveUpdates } from '../sockets/useLiveUpdates';
import { logout } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { toggleTheme } from '../store/themeSlice';

const NAV_ITEMS = [
  { label: 'Upcoming Events', path: '/' },
  { label: 'My Bookings', path: '/bookings' }
];

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const mode = useAppSelector((state) => state.theme.mode);
  const socketStatus = useLiveUpdates();

  const navLinks =
    user?.role === 'admin' ? [...NAV_ITEMS, { label: 'Admin Desk', path: '/admin' }] : NAV_ITEMS;

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <Box className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <RouterLink
              to="/"
              className="font-serif text-xl font-semibold tracking-tight text-[var(--ink-primary)] no-underline"
            >
              EventDesk
            </RouterLink>

            <nav className="flex items-center gap-1" aria-label="Primary navigation">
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

          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center gap-1.5 border border-[var(--border-hairline)] px-2 py-0.5 font-mono text-xs"
              style={{ borderRadius: '2px' }}
              title="Real-time WebSocket status"
            >
              <span
                className={`h-1.5 w-1.5 ${
                  socketStatus === 'live'
                    ? 'bg-emerald-600'
                    : socketStatus === 'connecting'
                      ? 'bg-amber-600'
                      : 'bg-stone-400'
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

            <Button size="small" variant="outlined" color="inherit" onClick={handleLogout}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </Box>
  );
}
