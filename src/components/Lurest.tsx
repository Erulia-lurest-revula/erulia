import { ArrowRight, Check } from 'lucide-react';
import { Button } from './ui/Button';
import { Eyebrow, Section } from './ui/Section';
import { Reveal } from './ui/Reveal';
import { KindChip } from './ui/KindChip';
import { links, lurest } from '../content/copy';

/** The honest stage stepper — Lurest's signature (never a fake progress bar). */
function StageStepper() {
  const { stages, activeIndex, label, caption } = lurest.stepper;
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center gap-2.5">
        <span className="size-2 animate-pulse rounded-full bg-warn" aria-hidden />
        <span className="font-mono text-micro uppercase tracking-[0.14em] text-warn">{label}</span>
      </div>
      <ol className="mt-5 space-y-3">
        {stages.map((stage, i) => {
          const state = i < activeIndex ? 'done' : i === activeIndex ? 'active' : 'todo';
          return (
            <li key={stage} className="flex items-center gap-3">
              <span
                className={`grid size-5 shrink-0 place-items-center rounded-full border text-micro ${
                  state === 'done'
                    ? 'border-ok bg-ok/15 text-ok'
                    : state === 'active'
                      ? 'border-warn text-warn'
                      : 'border-line-strong text-fg-dim'
                }`}
              >
                {state === 'done' ? <Check aria-hidden className="size-3" /> : i + 1}
              </span>
              <span
                className={`text-body ${
                  state === 'active' ? 'text-fg' : state === 'done' ? 'text-fg-mute' : 'text-fg-dim'
                }`}
              >
                {stage}
              </span>
              {state === 'active' && (
                <span className="ml-auto font-mono text-micro text-fg-dim">in progress…</span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-5 border-t border-line pt-4 text-small text-fg-dim">{caption}</p>
    </div>
  );
}

export function Lurest() {
  return (
    <Section id={lurest.id} theme="stone">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <Reveal className="lg:order-2">
          <Eyebrow tone="signal">{lurest.eyebrow}</Eyebrow>
          <h2 className="mt-4 font-serif text-title text-fg">
            {lurest.headline.pre}
            <em className="italic text-signal-soft">{lurest.headline.accent}</em>
            {lurest.headline.post}
          </h2>
          <p className="mt-5 max-w-lg text-lede text-fg-mute">{lurest.sub}</p>
          <div className="mt-8 flex items-center gap-4">
            <Button href={links.lurest} variant="signal">
              {lurest.cta} <ArrowRight aria-hidden className="size-4" />
            </Button>
            <span className="text-small text-fg-dim">{lurest.ctaNote}</span>
          </div>
        </Reveal>
        <Reveal delay={0.12} className="lg:order-1">
          <StageStepper />
        </Reveal>
      </div>

      <ul className="mt-16 grid gap-3 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3">
        {lurest.doors.map((d, i) => (
          <Reveal key={d.kind} delay={i * 0.06}>
            <li className="flex h-full gap-3.5 rounded-2xl border border-line bg-surface p-5 transition-colors duration-200 hover:border-line-strong hover:bg-surface-2">
              <KindChip kind={d.kind} tone="signal" />
              <div>
                <h3 className="text-body font-medium text-fg">{d.name}</h3>
                <p className="mt-1 text-small text-fg-mute">{d.text}</p>
              </div>
            </li>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
