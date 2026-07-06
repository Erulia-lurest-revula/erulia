import { ArrowRight } from 'lucide-react';
import { Button } from './ui/Button';
import { Headline, Section } from './ui/Section';
import { Reveal } from './ui/Reveal';
import { finalCta, links } from '../content/copy';

export function FinalCta() {
  return (
    <Section theme="dark">
      <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
        <Headline {...finalCta.headline} />
        <p className="text-lede text-fg-mute">{finalCta.sub}</p>
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <Button href={links.revula}>
            {finalCta.ctaPrimary} <ArrowRight aria-hidden className="size-4" />
          </Button>
          <Button href={links.lurest} variant="signal">
            {finalCta.ctaSecondary}
          </Button>
        </div>
        <p className="mt-2 font-mono text-small text-fg-dim">{finalCta.tease}</p>
      </Reveal>
    </Section>
  );
}
