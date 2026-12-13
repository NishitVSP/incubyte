import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import {
  Button,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Tooltip
} from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { toggleTheme } from '../../store/themeSlice';

const SECTION_LINKS = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Venues', href: '#venue-showcase' },
  { label: 'Live Feed', href: '#live-ticker' }
];

export function LandingHeader() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const mode = useAppSelector((state) => state.theme.mode);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4 sm:gap-8">
          <IconButton
            size="small"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open landing menu"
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

          <nav className="hidden items-center gap-6 md:flex" aria-label="Landing navigation">
            {SECTION_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[var(--ink-muted)] no-underline transition-colors hover:text-[var(--ink-primary)]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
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

          {user ? (
            <Button component={RouterLink} to="/events" variant="contained" size="small">
              Open Events Desk
            </Button>
          ) : (
            <>
              <Button
                component={RouterLink}
                to="/login"
                variant="outlined"
                color="inherit"
                size="small"
                sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
              >
                Sign in
              </Button>
              <Button component={RouterLink} to="/signup" variant="contained" size="small">
                Create account
              </Button>
            </>
          )}
        </div>
      </div>

      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{ sx: { width: 250, p: 2, borderRadius: 0 } }}
      >
        <div className="mb-4 border-b border-[var(--border-hairline)] pb-3">
          <Logo />
        </div>
        <List disablePadding className="space-y-1">
          {SECTION_LINKS.map((link) => (
            <ListItemButton
              key={link.href}
              component="a"
              href={link.href}
              onClick={() => setDrawerOpen(false)}
              sx={{ borderRadius: '3px' }}
            >
              <ListItemText primary={link.label} />
            </ListItemButton>
          ))}
        </List>
        <div className="mt-auto space-y-2 border-t border-[var(--border-hairline)] pt-3">
          {user ? (
            <Button
              component={RouterLink}
              to="/events"
              fullWidth
              variant="contained"
              onClick={() => setDrawerOpen(false)}
            >
              Open Events Desk
            </Button>
          ) : (
            <>
              <Button
                component={RouterLink}
                to="/login"
                fullWidth
                variant="outlined"
                color="inherit"
                onClick={() => setDrawerOpen(false)}
              >
                Sign in
              </Button>
              <Button
                component={RouterLink}
                to="/signup"
                fullWidth
                variant="contained"
                onClick={() => setDrawerOpen(false)}
              >
                Create account
              </Button>
            </>
          )}
        </div>
      </Drawer>
    </header>
  );
}
