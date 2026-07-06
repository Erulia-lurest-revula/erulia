import { Check } from 'lucide-react';
import { Eyebrow, Section } from './ui/Section';
import { Reveal } from './ui/Reveal';
import { how } from '../content/copy';

export function HowItWorks() {
  return (
    <Section id={how.id} className="border-y border-line">
      <Reveal className="mx-auto max-w-2xl text-center">
        <Eyebrow>{how.eyebrow}</Eyebrow>
        <h2 className="mt-4 font-serif text-title text-fg">{how.headline}</h2>
      </Reveal>

      {/* goal-gradient: the bar never starts at zero — capturing is already true */}
      <Reveal delay={0.1} className="mx-auto mt-12 max-w-3xl">
        <div className="flex items-center justify-between">
          <span className="font-mono text-micro uppercase tracking-[0.14em] text-ok">
            {how.progressLabel}
          </span>
          <span className="font-mono text-micro text-fg-dim">1 / 3</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
          <div className="h-full w-1/3 rounded-full bg-ok" />
        </div>
      </Reveal>

      <ol className="mx-auto mt-10 grid max-w-3xl gap-4">
        {how.steps.map((s, i) => (
          <Reveal key={s.k} delay={i * 0.1}>
            <li
              className={`flex gap-5 rounded-2xl border p-6 ${
                s.done ? 'border-ok/40 bg-[color-mix(in_oklab,var(--ok)_5%,var(--surface))]' : 'border-line bg-surface'
              }`}
            >
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-xl font-mono text-small ${
                  s.done ? 'bg-ok text-bg' : 'bg-surface-2 text-fg-dim'
                }`}
              >
                {s.done ? <Check aria-hidden className="size-5" /> : s.k}
              </span>
              <div>
                <h3 className="font-serif text-lede text-fg">{s.title}</h3>
                <p className="mt-1.5 max-w-xl text-body text-fg-mute">{s.text}</p>
              </div>
            </li>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}
