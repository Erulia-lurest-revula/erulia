import { ArrowRight, AudioWaveform, GraduationCap, Sparkles } from 'lucide-react';
import { Eyebrow, Section } from './ui/Section';
import { Reveal } from './ui/Reveal';
import { system } from '../content/copy';

const marks = [
  { icon: AudioWaveform, cls: 'bg-signal text-signal-ink' },
  { icon: Sparkles, cls: 'bg-gold text-gold-ink' },
  { icon: GraduationCap, cls: 'bg-fg text-bg' },
];

export function SystemFlow() {
  return (
    <Section className="border-y border-line !py-16 sm:!py-20">
      <Reveal className="mx-auto max-w-2xl text-center">
        <Eyebrow>{system.eyebrow}</Eyebrow>
        <h2 className="mt-4 font-serif text-title text-fg">{system.headline}</h2>
      </Reveal>
      <ol className="mx-auto mt-12 flex max-w-4xl flex-col items-stretch gap-2 sm:flex-row sm:items-start">
        {system.steps.map((s, i) => {
          const Mark = marks[i].icon;
          return (
            <li key={s.name} className="flex flex-1 flex-col items-center sm:flex-row sm:items-start">
              <Reveal delay={i * 0.12} className="flex flex-1 flex-col items-center gap-3 px-4 text-center">
                <span className={`grid size-11 place-items-center rounded-xl ${marks[i].cls}`}>
                  <Mark aria-hidden className="size-5" />
                </span>
                <div>
                  <span className="font-serif text-lede text-fg">{s.name}</span>{' '}
                  <span className="font-mono text-micro uppercase tracking-[0.12em] text-fg-dim">
                    {s.role}
                  </span>
                </div>
                <p className="max-w-[26ch] text-small text-fg-mute">{s.text}</p>
              </Reveal>
              {i < system.steps.length - 1 && (
                <ArrowRight
                  aria-hidden
                  className="my-2 size-4 shrink-0 rotate-90 self-center text-fg-dim sm:mt-14 sm:rotate-0 sm:self-auto"
                />
              )}
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
