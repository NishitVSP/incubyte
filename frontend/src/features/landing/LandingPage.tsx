import { Box } from '@mui/material';
import { Footer } from '../../components/Footer';
import { HeroSection } from './HeroSection';
import { HowItWorks } from './HowItWorks';
import { LandingHeader } from './LandingHeader';
import { LiveTicker } from './LiveTicker';
import { VenueShowcase } from './VenueShowcase';

export function LandingPage() {
  return (
    <Box className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <LandingHeader />
      <main className="flex-1">
        <HeroSection />
        <LiveTicker />
        <VenueShowcase />
        <HowItWorks />
      </main>
      <Footer />
    </Box>
  );
}
