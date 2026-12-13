import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test/renderWithProviders';
import { LandingPage } from './LandingPage';

describe('LandingPage', () => {
  it('renders header navigation, hero CTAs, and footer', () => {
    renderWithProviders(<LandingPage />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create account/i })).toHaveAttribute(
      'href',
      '/signup'
    );
    expect(screen.getAllByRole('link', { name: /sign in/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/built by nishitvsp/i)).toBeInTheDocument();
  });

  it('switches live preview tabs and interactive venue seat maps', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LandingPage />);

    await user.click(screen.getByRole('button', { name: /sports oval/i }));
    expect(screen.getByText(/stadium pitch/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /comedy club/i }));
    expect(screen.getByText(/comedy stage/i)).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /sports stadium oval/i })).toHaveAttribute(
      'href',
      '/?venue=sports#venue-showcase'
    );
  });
});
