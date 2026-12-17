'use client';

import { ReactNode, useEffect, useId, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Eye, Sparkles, Ticket } from 'lucide-react';
import type { FilmArt } from '@/services/showServices';

const ROTATE_MS = 6000;

const PERKS = [
  { icon: Eye, text: 'See the view from any seat in 3D before you book' },
  { icon: Sparkles, text: 'Let us pick the best seats together for your group' },
  { icon: Ticket, text: 'Pay with eSewa or Khalti, get QR tickets instantly' },
];

/**
 * Two-column frame shared by sign in, sign up and password reset: the films
 * now showing on the left (like the home hero), the form on the right.
 */
export default function AuthShell({ films, children }: { films: FilmArt[]; children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const film = films.length ? films[index % films.length] : null;

  useEffect(() => {
    if (films.length < 2 || reduceMotion) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % films.length), ROTATE_MS);
    return () => clearTimeout(t);
  }, [index, films.length, reduceMotion]);

  return (
    <div className="relative min-h-svh bg-[#0c0708] text-white lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(440px,1fr)]">
      {/* Films panel */}
      <aside className="relative hidden overflow-hidden lg:block" aria-label="Now showing">
        <AnimatePresence initial={false}>
          {film ? (
            <motion.div
              key={film.id}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: reduceMotion ? 1 : 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ opacity: { duration: 1.1 }, scale: { duration: ROTATE_MS / 1000 + 1.2, ease: 'easeOut' } }}
            >
              <Image src={film.backdropUrl} alt="" fill priority sizes="60vw" className="object-cover" />
            </motion.div>
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,#e74c3c55,transparent_55%),radial-gradient(ellipse_at_80%_90%,#f39c1233,transparent_50%)]" />
          )}
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0708] via-[#0c0708]/55 to-[#0c0708]/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0c0708]" />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Link href="/home" className="w-fit" aria-label="Book Your Seat home">
            <Image src="/logo.png" width={150} height={112} alt="Book Your Seat" className="h-auto w-[140px] brightness-0 invert" priority />
          </Link>

          <div className="max-w-xl">
            {film && (
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/90 backdrop-blur">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                Now showing · {film.title}
              </p>
            )}
            <h2 className="text-5xl font-black leading-[1.02] tracking-tight xl:text-6xl">Your seat is waiting.</h2>
            <ul className="mt-8 space-y-3.5">
              {PERKS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-white/80">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 backdrop-blur">
                    <Icon className="h-4 w-4 text-primary" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
            {films.length > 1 && (
              <div className="mt-10 flex gap-2.5">
                {films.map((f, i) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Show ${f.title}`}
                    aria-current={i === index % films.length}
                    className={`relative h-20 w-14 overflow-hidden rounded-md ring-2 transition ${i === index % films.length ? 'ring-white' : 'opacity-55 ring-transparent hover:opacity-100'}`}
                  >
                    <Image src={f.posterUrl} alt="" fill sizes="56px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Form */}
      <main className="relative flex min-h-svh flex-col px-5 py-6 sm:px-10">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.14),transparent_65%)] lg:hidden" />
        <div className="relative flex items-center justify-between">
          <Link href="/home" className="lg:hidden" aria-label="Book Your Seat home">
            <Image src="/logo.png" width={120} height={90} alt="Book Your Seat" className="h-auto w-[110px] brightness-0 invert" />
          </Link>
          <Link href="/home" className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-white/60 transition hover:bg-white/5 hover:text-white">
            <ArrowLeft className="h-4 w-4" />
            Back to movies
          </Link>
        </div>
        <div className="relative mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  );
}

/** Text input with a label, a leading icon and an optional trailing control. */
export function Field({
  label,
  icon: Icon,
  trailing,
  error,
  ...input
}: React.ComponentProps<'input'> & { label: string; icon: React.ElementType; trailing?: ReactNode; error?: string }) {
  const errorId = useId();
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-white/70">{label}</span>
      <span className="relative block">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-white/35" />
        <input
          {...input}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-11 pr-11 text-[15px] text-white outline-none transition placeholder:text-white/30 focus:border-primary/70 focus:bg-white/[0.06] focus:ring-4 focus:ring-primary/15 disabled:opacity-60 aria-[invalid]:border-primary"
        />
        {trailing && <span className="absolute right-1.5 top-1/2 -translate-y-1/2">{trailing}</span>}
      </span>
      {error && (
        <span id={errorId} className="mt-1.5 block text-xs text-[#ff8a7d]">
          {error}
        </span>
      )}
    </label>
  );
}

export const primaryButton =
  'inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary font-semibold text-white shadow-lg shadow-primary/25 transition hover:-translate-y-0.5 hover:bg-dark-primary disabled:translate-y-0 disabled:opacity-60';
