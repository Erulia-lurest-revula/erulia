import { ArrowRight, Check, NotebookPen } from 'lucide-react';
import { m, useReducedMotion } from 'framer-motion';
import { Button } from './ui/Button';
import { Container, Eyebrow, Headline } from './ui/Section';
import { KindChip } from './ui/KindChip';
import { hero, links } from '../content/copy';

/** The product truth as a picture: three sources converge into one note. */
function ConvergenceVignette() {
  const reduce = useReducedMotion();
  const v = hero.vignette;
  return (
    <m.div
      initial={reduce ? false : { opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
      className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5"
      aria-label="Three captured sources becoming one synthesized note"
      role="img"
    >
      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
        {/* the shelf */}
        <ul className="flex flex-1 flex-col gap-2.5">
          {v.sources.map((s) => (
            <li
              key={s.kind}
              className="flex items-center gap-2.5 rounded-xl border border-line bg-bg px-3 py-2.5"
            >
              <KindChip kind={s.kind} />
              <span className="min-w-0 truncate text-small text-fg-mute">{s.label}</span>
              <span className="ml-auto font-mono text-micro text-fg-dim">{s.anchor}</span>
            </li>
          ))}
        </ul>

        <ArrowRight aria-hidden className="mx-auto size-4 shrink-0 rotate-90 text-fg-dim sm:rotate-0" />

        {/* the note */}
        <div className="flex-1 rounded-xl border border-gold bg-[color-mix(in_oklab,var(--gold)_8%,var(--surface))] p-4 shadow-gold">
          <div className="flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-md bg-gold text-gold-ink">
              <NotebookPen aria-hidden className="size-3.5" />
            </span>
            <span className="font-serif text-body text-fg">{v.noteTitle}</span>
          </div>
          <div className="mt-3 space-y-1.5" aria-hidden>
            <div className="h-1.5 w-full rounded-full bg-surface-2" />
            <div className="h-1.5 w-4/5 rounded-full bg-surface-2" />
            <div className="h-1.5 w-3/5 rounded-full bg-surface-2" />
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
            <span className="font-mono text-micro uppercase tracking-[0.14em] text-fg-dim">
              {v.readinessLabel}
            </span>
            <span className="font-serif text-lede text-gold-strong">{v.readinessValue}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
            <m.div
              className="h-full rounded-full bg-gold"
              initial={reduce ? { width: `${v.readinessValue}%` } : { width: '8%' }}
              animate={{ width: `${v.readinessValue}%` }}
              transition={{ duration: 1.1, delay: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </div>
          <p className="mt-2 text-micro text-fg-dim">{v.noteMeta}</p>
        </div>
      </div>
    </m.div>
  );
}

export function Hero() {
  const reduce = useReducedMotion();
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: [0.2, 0.8, 0.2, 1] as const },
        };

  return (
    <div id="top" className="bg-bg pb-20 pt-32 sm:pb-28 sm:pt-40">
      <Container>
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
          <m.div {...rise(0)}>
            <Eyebrow>{hero.eyebrow}</Eyebrow>
          </m.div>
          <m.div {...rise(0.08)}>
            <Headline as="h1" size="display" {...hero.headline} />
          </m.div>
          <m.p {...rise(0.16)} className="max-w-xl text-lede text-fg-mute">
            {hero.sub}
          </m.p>
          <m.div {...rise(0.24)} className="flex flex-col items-center gap-3 sm:flex-row">
            <Button href={links.lurest}>
              {hero.ctaPrimary} <ArrowRight aria-hidden className="size-4" />
            </Button>
            <Button href="#lurest" variant="outline">
              {hero.ctaSecondary}
            </Button>
          </m.div>
          <m.p {...rise(0.32)} className="flex items-center gap-2 text-small text-fg-dim">
            <Check aria-hidden className="size-3.5 text-ok" />
            {hero.reassurance}
          </m.p>
        </div>

        <div className="mx-auto mt-16 max-w-3xl sm:mt-20">
          <ConvergenceVignette />
        </div>
      </Container>
    </div>
  );
}
