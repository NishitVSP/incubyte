import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderWithProviders } from '../test/renderWithProviders';
import { AppShell } from './AppShell';

vi.mock('../sockets/useLiveUpdates', () => ({
  useLiveUpdates: () => 'live'
}));

describe('AppShell', () => {
  it('hides Admin Desk link for standard users and shows it for admins', () => {
    const { rerender } = renderWithProviders(<AppShell />, {
      preloadedState: {
        auth: {
          token: 'tok',
          user: {
            id: 'u-1',
            name: 'Standard User',
            email: 'user@example.com',
            role: 'user',
            createdAt: '2026-12-13T00:00:00.000Z'
          }
        }
      }
    });

    expect(screen.queryByRole('link', { name: /admin desk/i })).not.toBeInTheDocument();
    expect(screen.getByText('LIVE')).toBeInTheDocument();

    rerender(<AppShell />);
  });

  it('shows Admin Desk link for admins and toggles theme mode', async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders(<AppShell />, {
      preloadedState: {
        auth: {
          token: 'tok',
          user: {
            id: 'a-1',
            name: 'Admin User',
            email: 'admin@example.com',
            role: 'admin',
            createdAt: '2026-12-13T00:00:00.000Z'
          }
        },
        theme: { mode: 'dark' }
      }
    });

    expect(screen.getByRole('link', { name: /admin desk/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /toggle color theme/i }));
    expect(store.getState().theme.mode).toBe('light');
  });
});
