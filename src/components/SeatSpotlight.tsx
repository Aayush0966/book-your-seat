'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useInView } from 'react-intersection-observer';
import { useReducedMotion } from 'framer-motion';
import { Box, Eye, Hand, Sparkles, Ticket } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buildHall, SEATS_PER_ROW, type HallSeat } from '@/lib/hallGeometry';
import { scoreColor } from './Booking/SeatMap';

const SeatView3D = dynamic(() => import('./Booking/SeatView3D'), { ssr: false });

// Stops of the automatic tour, by seat label.
const TOUR = [
  { label: 'G5', name: 'Sweet spot' },
  { label: 'A5', name: 'Front row' },
  { label: 'D1', name: 'Side seat' },
  { label: 'J8', name: 'Back row' },
];
const TOUR_MS = 5200;

interface SeatSpotlightProps {
  film?: { title: string; backdropUrl: string } | null;
}

/** Home page feature: a live 3D hall that shows what a seat's view is like. */
export default function SeatSpotlight({ film }: SeatSpotlightProps) {
  const hall = useMemo(() => buildHall(100, 'STANDARD'), []);
  // A believable, fixed crowd so the front rows have heads in them.
  const booked = useMemo(
    () => new Set(hall.seats.filter((s, i) => (Math.imul(i + 11, 2654435761) >>> 0) % 100 < 24 && !TOUR.some((t) => t.label === s.label)).map((s) => s.id)),
    [hall],
  );
  const none = useMemo(() => new Set<string>(), []);
  const byLabel = (label: string) => hall.seats.find((s) => s.label === label)!;

  const reduceMotion = !!useReducedMotion();
  const { ref, inView } = useInView({ rootMargin: '300px 0px' });
  const [mounted, setMounted] = useState(false);
  const [stop, setStop] = useState(0);
  const [eye, setEye] = useState<HallSeat>(() => byLabel(TOUR[0].label));
  const [touring, setTouring] = useState(true);

  // Mount the 3D hall the first time it scrolls near, then keep it mounted.
  if (inView && !mounted) setMounted(true);

  // Glide through a few seats until the visitor takes over.
  useEffect(() => {
    if (!touring || !inView || reduceMotion) return;
    const t = setTimeout(() => {
      const next = (stop + 1) % TOUR.length;
      setStop(next);
      setEye(byLabel(TOUR[next].label));
    }, TOUR_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touring, inView, reduceMotion, stop]);

  const sit = (seat: HallSeat) => {
    setTouring(false);
    setEye(seat);
  };

  return (
    <section id="seat-view" ref={ref} className="relative overflow-hidden py-16 md:py-24" aria-labelledby="seat-view-title">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[120px]" />
      {/* Phones: heading, hall, then the controls. Desktop: text left, hall right. */}
      <div className="container relative mx-auto grid gap-8 px-4 md:px-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-0">
        <div className="lg:col-start-1 lg:row-start-1">
          <div className="mb-3 flex items-center gap-2">
            <Box className="h-5 w-5 text-primary" />
            <span className="text-sm font-semibold uppercase tracking-wider text-primary">View from your seat</span>
          </div>
          <h2 id="seat-view-title" className="text-3xl font-black tracking-tight md:text-5xl">
            Know the view
            <br className="hidden md:block" /> before you buy.
          </h2>
          <p className="mt-4 max-w-lg text-white/65 md:text-lg">
            Every hall is modelled to scale, from the screen and the stepped rows to how high you sit. Sit in any seat, look around, and
            see who&apos;s in front of you. Each seat gets a score for how good its view is.
          </p>
        </div>

        <div className="max-lg:order-3 lg:col-start-1 lg:row-start-2">
          {/* Mini map: tap a seat to sit there. */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 lg:mt-7">
            <div className="mb-3 flex items-center justify-between text-xs text-white/50">
              <span className="flex items-center gap-1.5">
                <Hand className="h-3.5 w-3.5" />
                Tap a seat to sit there
              </span>
              <span className="tracking-[0.35em]">SCREEN ▲</span>
            </div>
            <div className="mx-auto mb-3 h-1 w-3/4 rounded-full bg-gradient-to-r from-transparent via-[#ffb48a] to-transparent opacity-70" />
            <div className="grid justify-center gap-[3px]" role="group" aria-label="Seats">
              {Array.from({ length: hall.rows }, (_, r) => (
                <div key={r} className="flex justify-center gap-[3px]">
                  {hall.seats.slice(r * SEATS_PER_ROW, (r + 1) * SEATS_PER_ROW).map((s) => {
                    const taken = booked.has(s.id);
                    const here = s.id === eye.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={taken}
                        onClick={() => sit(s)}
                        aria-label={`Sit in ${s.label}, view ${s.view.score} of 100`}
                        aria-pressed={here}
                        title={`${s.label} · ${s.view.score}/100`}
                        className={cn(
                          'h-4 w-4 rounded-[5px] transition sm:h-[18px] sm:w-[18px]',
                          (s.col === 1 || s.col === 7) && 'mr-2.5',
                          taken ? 'cursor-not-allowed bg-white/[0.07]' : 'hover:scale-125',
                          here && 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-[#140d0f]',
                        )}
                        style={taken ? undefined : { background: here ? '#ff4057' : scoreColor(s.view.score) }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="#movies"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 hover:bg-dark-primary"
            >
              <Ticket className="h-5 w-5" />
              Pick a movie
            </Link>
          </div>
        </div>

        {/* The live hall */}
        <div className="max-lg:order-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/10 bg-[#09090d] shadow-2xl shadow-black/60 sm:aspect-[16/11]">
            {mounted ? (
              <SeatView3D
                hall={hall}
                eye={eye}
                mode="seat"
                selected={none}
                booked={booked}
                artUrl={film?.backdropUrl}
                title={film?.title ?? 'Now showing'}
                prices={null}
                reducedMotion={reduceMotion}
                lookToken={0}
                onPick={sit}
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center text-sm text-white/40">Loading the hall…</div>
            )}
            <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0b0b10]/75 p-2.5 pr-4 backdrop-blur-md sm:left-4 sm:top-4">
              <span
                className="grid h-11 w-11 place-items-center rounded-full text-sm font-bold"
                style={{ background: `conic-gradient(${scoreColor(eye.view.score)} ${eye.view.score}%, #ffffff14 0)` }}
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#121217]">{eye.view.score}</span>
              </span>
              <span>
                <span className="block text-sm font-semibold">Seat {eye.label}</span>
                <span className="block text-xs text-white/60">
                  {eye.view.verdict} · {Math.round(eye.view.screenAngle)}° screen · {eye.view.distance.toFixed(1)} m
                </span>
              </span>
            </div>
            <span className="pointer-events-none absolute bottom-3 right-3 hidden items-center gap-1.5 rounded-full bg-[#0b0b10]/70 px-3 py-1.5 text-xs text-white/70 backdrop-blur sm:flex">
              <Eye className="h-3.5 w-3.5" />
              Drag to look around
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {TOUR.map((t, i) => {
              const active = eye.label === t.label;
              return (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => {
                    setStop(i);
                    sit(byLabel(t.label));
                  }}
                  aria-pressed={active}
                  className={cn(
                    'relative overflow-hidden rounded-full border px-4 py-2 text-xs font-semibold transition',
                    active ? 'border-primary/50 bg-primary/15 text-white' : 'border-white/10 bg-white/[0.04] text-white/65 hover:text-white',
                  )}
                >
                  {t.name} · {t.label}
                  {active && touring && inView && !reduceMotion && (
                    <span key={`${stop}`} className="absolute bottom-0 left-0 h-0.5 animate-[spotlight-progress_5.2s_linear] bg-primary" />
                  )}
                </button>
              );
            })}
            {!touring && (
              <button
                type="button"
                onClick={() => setTouring(true)}
                className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-white/55 transition hover:text-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Resume tour
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
