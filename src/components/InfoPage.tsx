import Link from 'next/link';
import { ReactNode } from 'react';
import { INFO_LINKS } from '@/lib/site';

interface InfoPageProps {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  updated?: string;
  current: string;
  children: ReactNode;
}

/** Shared frame for the footer's info pages (about, FAQs, terms, privacy…). */
export default function InfoPage({ eyebrow, title, intro, updated, current, children }: InfoPageProps) {
  return (
    <div className="min-h-screen bg-[#0c0708] text-white">
      <section className="relative overflow-hidden px-4 pb-20 pt-28 md:px-8 md:pt-32">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.12),transparent_65%)]" />
        <div className="relative mx-auto grid max-w-6xl gap-10 lg:grid-cols-[200px_minmax(0,1fr)]">
          <nav aria-label="Information pages" className="order-2 lg:order-1">
            <ul className="flex flex-wrap gap-2 lg:sticky lg:top-28 lg:flex-col lg:gap-1">
              {INFO_LINKS.map((l) => {
                const active = l.href === current;
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? 'page' : undefined}
                      className={`block rounded-full px-3.5 py-1.5 text-sm transition lg:rounded-lg ${
                        active ? 'bg-white/10 font-semibold text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <article className="order-1 max-w-3xl lg:order-2">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">{eyebrow}</p>
            <h1 className="mt-2 text-4xl font-black tracking-tight md:text-5xl">{title}</h1>
            {intro && <div className="mt-4 text-lg leading-relaxed text-white/70">{intro}</div>}
            {updated && <p className="mt-3 text-sm text-white/45">{`Last updated ${updated}`}</p>}
            <div className="info-prose mt-10 space-y-8 text-[15px] leading-relaxed text-white/75">{children}</div>
          </article>
        </div>
      </section>
    </div>
  );
}

/** A titled section inside an info page. */
export function InfoSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="mb-3 text-xl font-bold text-white">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
