import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Container, Eyebrow, Headline } from './ui/Section';
import { Footer } from './Footer';
import { legal, type LegalPageCopy } from '../content/copy';

/** Renders body text with the contact email turned into a live mailto link. */
function Body({ text }: { text: string }) {
  const parts = text.split(legal.contactEmail);
  return (
    <p className="mt-3 text-body text-fg-mute">
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 && (
            <a
              href={`mailto:${legal.contactEmail}`}
              className="text-gold-strong underline decoration-gold-soft underline-offset-2 hover:decoration-gold-strong"
            >
              {legal.contactEmail}
            </a>
          )}
        </span>
      ))}
    </p>
  );
}

/** /privacy and /terms — same editorial frame as the landing page, one column. */
export function LegalPage({ page }: { page: LegalPageCopy }) {
  useEffect(() => {
    document.title = page.docTitle;
  }, [page.docTitle]);

  return (
    <>
      <header className="border-b border-line bg-bg">
        <Container className="flex h-16 items-center justify-between">
          <a href="/" className="font-serif text-[1.35rem] italic tracking-tight text-fg">
            Erulia
          </a>
          <a
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-body text-fg-mute transition-colors duration-150 hover:bg-surface-2 hover:text-fg"
          >
            <ArrowLeft aria-hidden className="size-4" /> {legal.backToSite}
          </a>
        </Container>
      </header>

      <main className="bg-bg py-16 text-fg sm:py-24">
        <Container className="max-w-2xl">
          <Eyebrow>{page.eyebrow}</Eyebrow>
          <div className="mt-4">
            <Headline as="h1" {...page.headline} />
          </div>
          <p className="mt-3 font-mono text-micro uppercase tracking-[0.12em] text-fg-dim">
            {legal.updated}
          </p>
          <p className="mt-6 text-lede text-fg-mute">{page.intro}</p>

          {page.sections.map((s) => (
            <section key={s.title} className="mt-10 border-t border-line pt-6">
              <h2 className="font-serif text-lede text-fg">{s.title}</h2>
              {s.body.map((b) => (
                <Body key={b.slice(0, 32)} text={b} />
              ))}
            </section>
          ))}
        </Container>
      </main>

      <Footer />
    </>
  );
}
