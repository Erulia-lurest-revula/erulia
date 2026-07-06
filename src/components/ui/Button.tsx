import type { ComponentPropsWithoutRef, ReactNode } from 'react';

type Variant = 'gold' | 'signal' | 'ghost' | 'outline';

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-6 text-body font-medium ' +
  'transition-[background,transform,box-shadow] duration-150 ease-out select-none ' +
  'active:scale-[0.985] disabled:pointer-events-none disabled:opacity-45';

const variants: Record<Variant, string> = {
  gold:
    'bg-gold text-gold-ink shadow-gold ' +
    'hover:bg-gold-strong active:bg-[oklch(0.68_0.125_78)]',
  signal:
    'bg-signal text-signal-ink ' +
    'hover:brightness-105 active:brightness-95',
  ghost:
    'text-fg-mute hover:bg-surface-2 hover:text-fg active:bg-surface',
  outline:
    'border border-line-strong text-fg ' +
    'hover:bg-surface-2 hover:border-fg-dim active:bg-surface',
};

type ButtonProps = { variant?: Variant; children: ReactNode } & (
  | ({ href: string } & ComponentPropsWithoutRef<'a'>)
  | ({ href?: undefined } & ComponentPropsWithoutRef<'button'>)
);

export function Button({ variant = 'gold', children, className = '', ...rest }: ButtonProps) {
  const cls = `${base} ${variants[variant]} ${className}`;
  if ('href' in rest && rest.href !== undefined) {
    return (
      <a className={cls} {...(rest as ComponentPropsWithoutRef<'a'>)}>
        {children}
      </a>
    );
  }
  return (
    <button className={cls} {...(rest as ComponentPropsWithoutRef<'button'>)}>
      {children}
    </button>
  );
}
