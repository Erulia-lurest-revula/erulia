import { Container } from './ui/Section';
import { footer } from '../content/copy';

export function Footer() {
  return (
    <footer data-theme="dark" className="border-t border-line bg-bg py-14 text-fg">
      <Container>
        <div className="flex flex-col gap-10 sm:flex-row sm:justify-between">
          <div>
            <div className="font-serif text-lede italic text-fg">{footer.brand}</div>
            <p className="mt-2 max-w-[28ch] text-small text-fg-dim">{footer.tagline}</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {footer.columns.map((col) => (
              <div key={col.title}>
                <div className="font-mono text-micro uppercase tracking-[0.14em] text-fg-dim">
                  {col.title}
                </div>
                <ul className="mt-3 space-y-2">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <a
                        href={l.href}
                        className="inline-block py-1 text-small text-fg-mute transition-colors duration-150 hover:text-fg"
                      >
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="mt-12 border-t border-line pt-6 text-micro text-fg-dim">{footer.copyright}</p>
      </Container>
    </footer>
  );
}
