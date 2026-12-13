import { Link as RouterLink } from 'react-router-dom';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <Logo />
            <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
              Real-time event ticket booking engine with category-custom seat maps, PostgreSQL row
              locking, and live Socket.IO synchronization.
            </p>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm list-none p-0 m-0">
              <li>
                <RouterLink
                  to="/events"
                  className="text-[var(--ink-primary)] no-underline hover:text-[#FF2E86]"
                >
                  Upcoming Events
                </RouterLink>
              </li>
              <li>
                <RouterLink
                  to="/bookings"
                  className="text-[var(--ink-primary)] no-underline hover:text-[#FF2E86]"
                >
                  My Bookings
                </RouterLink>
              </li>
              <li>
                <RouterLink
                  to="/admin"
                  className="text-[var(--ink-primary)] no-underline hover:text-[#FF2E86]"
                >
                  Admin Desk
                </RouterLink>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Venue Layouts
            </h3>
            <ul className="space-y-2 text-sm list-none p-0 m-0">
              <li>
                <RouterLink
                  to="/?venue=movie#venue-showcase"
                  className="text-[var(--ink-primary)] no-underline hover:text-[#FF2E86]"
                >
                  Cinema &amp; Theatre Screen
                </RouterLink>
              </li>
              <li>
                <RouterLink
                  to="/?venue=sports#venue-showcase"
                  className="text-[var(--ink-primary)] no-underline hover:text-[#FF2E86]"
                >
                  Sports Stadium Oval
                </RouterLink>
              </li>
              <li>
                <RouterLink
                  to="/?venue=comedy#venue-showcase"
                  className="text-[var(--ink-primary)] no-underline hover:text-[#FF2E86]"
                >
                  Comedy Cabaret Stage
                </RouterLink>
              </li>
              <li>
                <RouterLink
                  to="/?venue=concert#venue-showcase"
                  className="text-[var(--ink-primary)] no-underline hover:text-[#FF2E86]"
                >
                  Concert Pit &amp; Bowl
                </RouterLink>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Architecture
            </h3>
            <ul className="space-y-2 font-mono text-xs text-[var(--ink-muted)] list-none p-0 m-0">
              <li>Node.js · Express · TS</li>
              <li>PostgreSQL · FOR UPDATE</li>
              <li>Socket.IO Live Sync</li>
              <li>React · MUI · Tailwind · RTK</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[var(--border-hairline)] pt-5 font-mono text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center">
          <span>© 2026 EventDesk · Built by NishitVSP</span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 bg-[#FF2E86]" style={{ borderRadius: '2px' }} />
            TDD Kata · Event Ticket Booking System
          </span>
        </div>
      </div>
    </footer>
  );
}
