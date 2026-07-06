import type { ReactNode } from 'react';

/** Max-width wrapper — 12-col desktop, collapses naturally on tablet/mobile. */
export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>;
}

/**
 * A page band. `theme` flips the semantic tokens for the whole section
 * (dark = Revula charcoal, stone = Lurest stone).
 */
export function Section({
  id,
  theme,
  children,
  className = '',
}: {
  id?: string;
  theme?: 'dark' | 'stone';
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      data-theme={theme}
      className={`bg-bg py-20 text-fg sm:py-28 ${className}`}
    >
      <Container>{children}</Container>
    </section>
  );
}

export function Eyebrow({ children, tone = 'gold' }: { children: ReactNode; tone?: 'gold' | 'signal' }) {
  return (
    <div
      className={`font-mono text-micro uppercase tracking-[0.16em] ${
        tone === 'signal' ? 'text-signal-soft' : 'text-gold-strong'
      }`}
    >
      {children}
    </div>
  );
}

/** Serif section headline with one italic accent word — the house style. */
export function Headline({
  pre,
  accent,
  post,
  as: Tag = 'h2',
  size = 'title',
}: {
  pre: string;
  accent?: string;
  post?: string;
  as?: 'h1' | 'h2';
  size?: 'display' | 'title';
}) {
  return (
    <Tag className={`font-serif font-normal text-fg ${size === 'display' ? 'text-display' : 'text-title'}`}>
      {pre}
      {accent && <em className="italic text-gold-strong">{accent}</em>}
      {post}
    </Tag>
  );
}
