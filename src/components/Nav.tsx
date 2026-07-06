import { useEffect, useState } from 'react';
import { Button } from './ui/Button';
import { Container } from './ui/Section';
import { links, nav } from '../content/copy';

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background,border-color,box-shadow] duration-300 ${
        scrolled
          ? 'border-b border-line bg-[oklch(0.976_0.004_92/0.85)] shadow-[0_8px_30px_-18px_oklch(0.4_0.03_70/0.3)] backdrop-blur-md'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <Container className="flex h-16 items-center justify-between">
        <a href="#top" className="font-serif text-[1.35rem] italic tracking-tight text-fg">
          {nav.brand}
        </a>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {nav.links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-lg px-3 py-2 text-body text-fg-mute transition-colors duration-150 hover:bg-surface-2 hover:text-fg"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <Button href={links.revula} className="min-h-10 px-5 text-small">
          {nav.cta}
        </Button>
      </Container>
    </header>
  );
}
