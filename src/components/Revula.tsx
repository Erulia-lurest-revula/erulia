import { ArrowRight } from 'lucide-react';
import { Button } from './ui/Button';
import { Eyebrow, Headline, Section } from './ui/Section';
import { Reveal } from './ui/Reveal';
import { links, revula } from '../content/copy';

const toneColor = { ok: 'var(--ok)', warn: 'var(--warn)', danger: 'var(--danger)' } as const;

/** Readiness at a glance — Revula's core surface, redrawn with site tokens. */
function ReadinessVignette() {
  const v = revula.vignette;
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div className="font-mono text-micro uppercase tracking-[0.14em] text-fg-dim">{v.label}</div>
      <ul className="mt-4 space-y-4">
        {v.subjects.map((s) => (
          <li key={s.name}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-body text-fg">{s.name}</span>
              <span className="font-mono text-micro text-fg-dim">{s.code}</span>
              <span
                className="ml-auto font-serif text-lede tabular-nums"
                style={{ color: toneColor[s.tone] }}
              >
                {s.value}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
              <div
                className="h-full rounded-full transition-[width] duration-700"
                style={{ width: `${s.value}%`, background: toneColor[s.tone] }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-5 border-t border-line pt-4 text-small text-fg-dim">{v.footnote}</p>
    </div>
  );
}

export function Revula() {
  return (
    <Section id={revula.id}>
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <Eyebrow>{revula.eyebrow}</Eyebrow>
          <div className="mt-4">
            <Headline {...revula.headline} />
          </div>
          <p className="mt-5 max-w-lg text-lede text-fg-mute">{revula.sub}</p>
          <div className="mt-8 flex items-center gap-4">
            <Button href={links.revula}>
              {revula.cta} <ArrowRight aria-hidden className="size-4" />
            </Button>
            <span className="text-small text-fg-dim">{revula.ctaNote}</span>
          </div>
        </Reveal>
        <Reveal delay={0.12}>
          <ReadinessVignette />
        </Reveal>
      </div>

      <dl className="mt-16 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
        {revula.benefits.map((b, i) => (
          <Reveal key={b.title} delay={i * 0.08}>
            <div className="border-t-2 border-gold pt-4">
              <dt className="font-serif text-lede text-fg">{b.title}</dt>
              <dd className="mt-2 text-body text-fg-mute">{b.text}</dd>
            </div>
          </Reveal>
        ))}
      </dl>
    </Section>
  );
}
