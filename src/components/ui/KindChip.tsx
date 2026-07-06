/** The source-kind letter chip (L·Y·P·S·A·N) — Lurest's shelf language. */
export function KindChip({ kind, tone = 'gold' }: { kind: string; tone?: 'gold' | 'signal' }) {
  return (
    <span
      aria-hidden
      className={`grid size-6 shrink-0 place-items-center rounded-md font-mono text-micro ${
        tone === 'signal'
          ? 'bg-surface-2 text-signal-soft'
          : 'bg-surface-2 text-gold-strong'
      }`}
    >
      {kind}
    </span>
  );
}
