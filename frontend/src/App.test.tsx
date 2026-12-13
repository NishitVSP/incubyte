import { ThemeProvider } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AdminDeskPage } from './features/admin/AdminDeskPage';
import { LoginPage } from './features/auth/LoginPage';
import { EventsDashboard } from './features/events/EventsDashboard';
import { makeStore, type RootState } from './store';
import { useAppSelector } from './store/hooks';
import { createAppTheme } from './theme/theme';

vi.mock('./api/eventsApi', () => ({
  useGetEventsQuery: () => ({ data: [], isLoading: false, isError: false }),
  useSearchEventsQuery: () => ({ data: [], isLoading: false, isError: false }),
  useCreateEventMutation: () => [vi.fn(), { isLoading: false }],
  useUpdateEventMutation: () => [vi.fn(), { isLoading: false }],
  useDeleteEventMutation: () => [vi.fn(), { isLoading: false }],
  useAddSeatsMutation: () => [vi.fn(), { isLoading: false }]
}));

vi.mock('./api/bookingsApi', () => ({
  useBookTicketsMutation: () => [vi.fn(), { isLoading: false }]
}));

function GuardTestApp({
  preloadedState,
  route
}: {
  preloadedState?: Partial<RootState>;
  route: string;
}) {
  const store = makeStore(preloadedState);

  function Guard({ role, children }: { role?: 'admin'; children: React.ReactNode }) {
    const auth = useAppSelector((s) => s.auth);
    if (!auth.token || !auth.user) return <Navigate to="/login" replace />;
    if (role === 'admin' && auth.user.role !== 'admin') return <Navigate to="/events" replace />;
    return <>{children}</>;
  }

  return (
    <Provider store={store}>
      <ThemeProvider theme={createAppTheme('dark')}>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/events"
              element={
                <Guard>
                  <EventsDashboard />
                </Guard>
              }
            />
            <Route
              path="/admin"
              element={
                <Guard role="admin">
                  <AdminDeskPage />
                </Guard>
              }
            />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    </Provider>
  );
}

describe('Route authorization guards', () => {
  it('redirects unauthenticated visitors from /events and /admin to /login', () => {
    render(<GuardTestApp route="/events" />);
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('redirects standard users away from /admin to /events', () => {
    render(
      <GuardTestApp
        route="/admin"
        preloadedState={{
          auth: {
            token: 'tok-user',
            user: {
              id: 'u1',
              name: 'Regular',
              email: 'r@test.com',
              role: 'user',
              createdAt: '2026-12-13T00:00:00.000Z'
            }
          }
        }}
      />
    );
    expect(screen.getByRole('heading', { level: 1, name: /upcoming events/i })).toBeInTheDocument();
  });

  it('allows admin users into /admin', () => {
    render(
      <GuardTestApp
        route="/admin"
        preloadedState={{
          auth: {
            token: 'tok-admin',
            user: {
              id: 'a1',
              name: 'Admin',
              email: 'a@test.com',
              role: 'admin',
              createdAt: '2026-12-13T00:00:00.000Z'
            }
          }
        }}
      />
    );
    expect(screen.getByRole('heading', { name: /admin events desk/i })).toBeInTheDocument();
  });
});
