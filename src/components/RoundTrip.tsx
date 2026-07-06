import { useRef, useState } from 'react';
import { Check, MousePointerClick } from 'lucide-react';
import { Eyebrow, Headline, Section } from './ui/Section';
import { Reveal } from './ui/Reveal';
import { roundTrip } from '../content/copy';

type SourceKey = 'lecture' | 'pdf';

/**
 * The reciprocity moment: a live taste of the citation round-trip, free on
 * the page. Tap a citation chip in the note → the matching transcript
 * segment lights up. The anchors mirror Lurest's canon showcase sources.
 */
export function RoundTrip() {
  const [tab, setTab] = useState<SourceKey>('lecture');
  const [active, setActive] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const data = roundTrip[tab];

  const jump = (at: string) => {
    setActive(at);
    const el = listRef.current?.querySelector<HTMLElement>(`[data-at="${CSS.escape(at)}"]`);
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const switchTab = (k: SourceKey) => {
    setTab(k);
    setActive(null);
  };

  return (
    <Section theme="dark">
      <Reveal className="mx-auto max-w-2xl text-center">
        <Eyebrow>{roundTrip.eyebrow}</Eyebrow>
        <div className="mt-4">
          <Headline {...roundTrip.headline} />
        </div>
        <p className="mt-5 text-lede text-fg-mute">{roundTrip.sub}</p>
      </Reveal>

      {/* source picker — a small choice they make before the payoff */}
      <Reveal delay={0.1} className="mt-10 flex justify-center">
        <div role="tablist" aria-label="Pick a source kind" className="flex gap-1 rounded-xl border border-line bg-surface p-1">
          {(['lecture', 'pdf'] as const).map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              onClick={() => switchTab(k)}
              className={`min-h-11 rounded-[10px] px-5 text-body transition-colors duration-150 ${
                tab === k
                  ? 'bg-gold font-medium text-gold-ink'
                  : 'text-fg-mute hover:bg-surface-2 hover:text-fg'
              }`}
            >
              {roundTrip.tabs[k]}
            </button>
          ))}
        </div>
      </Reveal>

      <Reveal delay={0.18} className="mx-auto mt-8 grid max-w-4xl gap-4 lg:grid-cols-2">
        {/* the Revula note */}
        <article className="rounded-2xl border border-gold bg-[color-mix(in_oklab,var(--gold)_7%,var(--surface))] p-6 shadow-gold">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-serif text-lede text-fg">Revula’s note</h3>
            <span className="flex items-center gap-1.5 font-mono text-micro uppercase tracking-[0.12em] text-gold-soft">
              <MousePointerClick aria-hidden className="size-3.5" /> {roundTrip.hint}
            </span>
          </div>
          <p className="mt-4 text-body leading-7 text-fg-mute">
            {data.note.map((part, i) =>
              'cite' in part && part.cite ? (
                <button
                  key={i}
                  onClick={() => jump(part.cite!)}
                  aria-pressed={active === part.cite}
                  className={`relative mx-0.5 inline-flex min-h-6 items-center rounded-md border px-1.5 font-mono text-micro align-[2px] transition-all duration-150 before:absolute before:-inset-x-1 before:-inset-y-2.5 before:content-[''] ${
                    active === part.cite
                      ? 'border-gold bg-gold text-gold-ink shadow-gold'
                      : 'border-gold/50 bg-transparent text-gold-soft hover:border-gold hover:bg-gold/10 active:bg-gold/20'
                  }`}
                >
                  {part.cite}
                </button>
              ) : (
                <span key={i}>{'text' in part ? part.text : null}</span>
              ),
            )}
          </p>
        </article>

        {/* the Lurest source */}
        <article className="rounded-2xl border border-line bg-surface p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-serif text-lede text-fg">{data.sourceTitle}</h3>
            <span className="shrink-0 font-mono text-micro text-fg-dim">{data.sourceMeta}</span>
          </div>
          <ol ref={listRef} className="mt-4 max-h-64 space-y-1 overflow-y-auto pr-1" aria-label="Transcript segments">
            {data.segments.map((s) => {
              const isActive = active === s.at;
              return (
                <li
                  key={s.at}
                  data-at={s.at}
                  className={`rounded-xl border p-3 transition-all duration-200 ${
                    isActive
                      ? 'border-gold bg-gold/10'
                      : s.cited
                        ? 'border-line-strong bg-surface-2'
                        : 'border-transparent'
                  }`}
                >
                  <div className="flex gap-3">
                    <span
                      className={`w-12 shrink-0 pt-0.5 font-mono text-micro tabular-nums ${
                        isActive ? 'text-gold-soft' : 'text-fg-dim'
                      }`}
                    >
                      {s.at}
                    </span>
                    <div>
                      <p className="text-small text-fg-mute">{s.text}</p>
                      {s.cited && (
                        <span
                          className={`mt-1.5 inline-flex items-center gap-1 font-mono text-micro uppercase tracking-[0.1em] ${
                            isActive ? 'text-gold-soft' : 'text-fg-dim'
                          }`}
                        >
                          <Check aria-hidden className="size-3" /> {roundTrip.citedMark}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </article>
      </Reveal>

      <Reveal delay={0.26} className="mt-8 text-center">
        <p className="font-mono text-small text-fg-dim">{roundTrip.proofLine}</p>
      </Reveal>
    </Section>
  );
}
