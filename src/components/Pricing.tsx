import { useState, type FormEvent } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from './ui/Button';
import { Eyebrow, Headline, Section } from './ui/Section';
import { Reveal } from './ui/Reveal';
import { links, pricing } from '../content/copy';
import { joinWaitlist } from '../lib/waitlist';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type WaitStatus = 'idle' | 'submitting' | 'success' | 'duplicate' | 'invalid' | 'error';

/** Founding member — waitlist-only, so it carries the site's live email capture. */
function FoundingWaitlist() {
  const f = pricing.founding;
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<WaitStatus>('idle');
  const done = status === 'success' || status === 'duplicate';

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setStatus('invalid');
      return;
    }
    setStatus('submitting');
    const r = await joinWaitlist(value);
    setStatus(r.ok === true ? 'success' : r.ok === 'duplicate' ? 'duplicate' : 'error');
  };

  return (
    <aside className="rounded-2xl border border-line-strong bg-surface p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="inline-block rounded-md bg-surface-2 px-2.5 py-1 font-mono text-micro uppercase tracking-[0.1em] text-fg-mute">
            {f.badge}
          </span>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="text-body font-medium text-fg">{f.name}</h3>
            <span className="font-serif text-lede tracking-tight text-fg">
              {f.price}
              <span className="ml-1 font-sans text-small text-fg-dim">{f.per}</span>
            </span>
          </div>
          <p className="mt-2 max-w-md text-small text-fg-mute">{f.note}</p>
        </div>

        <div className="lg:w-[22rem] lg:shrink-0">
          {done ? (
            <p className="flex items-start gap-2 text-small text-fg" role="status">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-ok" />
              {status === 'success' ? f.form.success : f.form.duplicate}
            </p>
          ) : (
            <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <label htmlFor="waitlist-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="waitlist-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder={f.form.placeholder}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status !== 'idle' && status !== 'submitting') setStatus('idle');
                  }}
                  aria-invalid={status === 'invalid'}
                  className="min-h-11 flex-1 rounded-[10px] border border-line-strong bg-bg px-3.5 text-body text-fg transition-colors placeholder:text-fg-dim focus:border-gold"
                />
                <Button type="submit" disabled={status === 'submitting'} className="min-h-11">
                  {status === 'submitting' ? f.form.submitting : f.form.submit}
                </Button>
              </div>
              {status === 'invalid' || status === 'error' ? (
                <p role="alert" className="text-micro text-danger">
                  {status === 'invalid' ? f.form.invalid : f.form.error}
                </p>
              ) : (
                <p className="text-micro text-fg-dim">{f.form.consent}</p>
              )}
            </form>
          )}
        </div>
      </div>
    </aside>
  );
}

export function Pricing() {
  return (
    <Section id={pricing.id}>
      <Reveal className="mx-auto max-w-2xl text-center">
        <Eyebrow>{pricing.eyebrow}</Eyebrow>
        <div className="mt-4">
          <Headline {...pricing.headline} />
        </div>
        <p className="mt-5 text-lede text-fg-mute">{pricing.sub}</p>
      </Reveal>

      {/* anchoring: free front door first, monthly as reference, featured annual third */}
      <div className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {pricing.plans.map((p, i) => (
          <Reveal key={p.name} delay={i * 0.08} className="h-full">
            <article
              className={`relative flex h-full flex-col rounded-2xl border p-6 transition-transform duration-200 ${
                p.featured
                  ? 'border-gold bg-[color-mix(in_oklab,var(--gold)_6%,var(--surface))] shadow-gold lg:-translate-y-2'
                  : 'border-line bg-surface'
              }`}
            >
              {p.badge && (
                <span className="absolute -top-3 left-5 rounded-md bg-gold px-2.5 py-1 font-mono text-micro uppercase tracking-[0.1em] text-gold-ink">
                  {p.badge}
                </span>
              )}
              <h3 className="text-body font-medium text-fg-mute">{p.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-serif text-title tracking-tight text-fg">{p.price}</span>
                <span className="text-small text-fg-dim">{p.per}</span>
              </div>
              <p className="mt-2 text-small text-fg-mute">{p.note}</p>
            </article>
          </Reveal>
        ))}
      </div>

      {/* founding member — waitlist-only, kept apart from the everyday tiers */}
      <Reveal delay={0.16} className="mx-auto mt-6 max-w-5xl">
        <FoundingWaitlist />
      </Reveal>

      {/* the honest path — free door in, upgrade when ready, and what you keep */}
      <Reveal delay={0.2} className="mx-auto mt-12 max-w-xl">
        <ol className="relative space-y-6 border-l border-line-strong pl-6">
          {pricing.timeline.map((t, i) => (
            <li key={t.label} className="relative">
              <span
                className={`absolute -left-[30px] top-1 size-2 rounded-full ${
                  i === 0 ? 'bg-ok' : i === 1 ? 'bg-warn' : 'bg-gold'
                }`}
                aria-hidden
              />
              <div className="font-mono text-micro uppercase tracking-[0.12em] text-fg-dim">
                {t.label}
              </div>
              <p className="mt-1 text-body text-fg-mute">{t.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-col items-center gap-3">
          <Button href={links.lurest} className="w-full sm:w-auto">
            {pricing.cta} <ArrowRight aria-hidden className="size-4" />
          </Button>
          <p className="text-micro text-fg-dim">{pricing.finePrint}</p>
        </div>
      </Reveal>
    </Section>
  );
}
