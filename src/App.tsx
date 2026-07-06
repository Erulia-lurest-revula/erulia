import { LazyMotion, domAnimation } from 'framer-motion';
import { Nav } from './components/Nav';
import { Hero } from './components/Hero';
import { SystemFlow } from './components/SystemFlow';
import { RoundTrip } from './components/RoundTrip';
import { Revula } from './components/Revula';
import { Lurest } from './components/Lurest';
import { HowItWorks } from './components/HowItWorks';
import { Pricing } from './components/Pricing';
import { FinalCta } from './components/FinalCta';
import { Footer } from './components/Footer';
import { LegalPage } from './components/LegalPage';
import { privacyPage, termsPage } from './content/copy';

export default function App() {
  // Two static legal pages don't warrant a router: pick by pathname at load.
  // Unknown paths fall through to the landing page (the host rewrites all
  // routes to index.html, so pre-launch product links resolve here too).
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === privacyPage.path) return <LegalPage page={privacyPage} />;
  if (path === termsPage.path) return <LegalPage page={termsPage} />;

  return (
    <LazyMotion features={domAnimation} strict>
      <Nav />
      <main>
        <Hero />
        <SystemFlow />
        <RoundTrip />
        <Revula />
        <Lurest />
        <HowItWorks />
        <Pricing />
        <FinalCta />
      </main>
      <Footer />
    </LazyMotion>
  );
}
