import { Button, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Reveal } from '../../components/Reveal';
import { useAppSelector } from '../../store/hooks';

const STEPS = [
  {
    step: '01',
    title: 'Filter & inspect live maps',
    body: 'Search upcoming events by name, venue, category, date range, or price, then choose seats directly on the custom venue layout.'
  },
  {
    step: '02',
    title: 'Atomic seat lock in PostgreSQL',
    body: 'Transactions acquire row-level locks (`FOR UPDATE`) so concurrent buyers never oversell or double-book remaining seats.'
  },
  {
    step: '03',
    title: 'Real-time Socket.IO & instant cancel',
    body: 'Every connected browser receives live seat updates immediately. Cancel eligible bookings anytime before the event starts.'
  }
];

export function HowItWorks() {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <section
      id="how-it-works"
      className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/40 py-12 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal>
          <div className="mb-8">
            <Typography variant="h4" component="h2" className="text-2xl font-bold sm:text-3xl">
              How EventDesk Works
            </Typography>
            <div className="mt-2 h-0.5 w-14 bg-[#FF2E86]" />
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {STEPS.map((item, idx) => (
            <Reveal key={item.step} delayMs={idx * 90}>
              <div
                className="group h-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[#FF2E86]"
                style={{ borderRadius: '3px' }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#FF2E86]">
                    STEP {item.step}
                  </span>
                  <span className="h-1.5 w-8 bg-[var(--border-hairline)] transition-colors group-hover:bg-[#FF2E86]" />
                </div>
                <h3 className="text-lg font-semibold text-[var(--ink-primary)]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">{item.body}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delayMs={180}>
          <div
            className="mt-10 flex flex-col items-start justify-between gap-6 border border-[#FF2E86]/40 bg-[var(--bg-surface)] p-6 sm:flex-row sm:items-center"
            style={{ borderRadius: '3px' }}
          >
            <div>
              <div className="font-mono text-xs uppercase text-[#FF2E86]">Ready to book</div>
              <h3 className="mt-1 text-xl font-bold text-[var(--ink-primary)]">
                Explore live events or manage schedules as an admin
              </h3>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button component={RouterLink} to={user ? '/events' : '/signup'} variant="contained">
                {user ? 'Go to Upcoming Events' : 'Create free account'}
              </Button>
              {!user && (
                <Button component={RouterLink} to="/login" variant="outlined" color="inherit">
                  Sign in
                </Button>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
