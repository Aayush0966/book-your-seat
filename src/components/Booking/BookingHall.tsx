'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Box,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  LayoutGrid,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useBooking } from '@/context/bookingContext';
import { cn } from '@/lib/utils';
import { formatCinemaDate, formatCinemaTime } from '@/lib/cinemaTime';
import { formatRs, pricesForShow, TIER_ORDER } from '@/lib/pricing';
import { formatRuntime, genreList } from '@/lib/movieFormat';
import { bestSeats, buildHall, SEATS_PER_ROW, type HallSeat } from '@/lib/hallGeometry';
import type { CameraMode } from '@/lib/theatreScene';
import type { Movie, SeatWithPrice } from '@/types/movie';
import SeatMap, { scoreColor, TIER_COLOR, TIER_NAME } from './SeatMap';
import BookingSteps from './BookingSteps';

const SeatView3D = dynamic(() => import('./SeatView3D'), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center text-sm text-white/60">
      <span className="animate-pulse">Opening the hall…</span>
    </div>
  ),
});

const TIERS = TIER_ORDER;
const rs = formatRs;
const MAX_PARTY = 10;

const BookingHall: FC<{ movie: Movie }> = ({ movie }) => {
  const { setStep, selectedShow, selectedSeats, setSelectedSeats, selectedDate } = useBooking();
  const reducedMotion = !!useReducedMotion();

  const hall = useMemo(
    () => buildHall(selectedShow?.screen?.totalSeats ?? 0, selectedShow?.screen?.type),
    [selectedShow?.screen?.totalSeats, selectedShow?.screen?.type],
  );
  const prices = useMemo(() => pricesForShow(selectedShow), [selectedShow]);

  const booked = useMemo(() => {
    const taken = new Set<string>();
    if (!selectedShow?.bookings || !selectedDate) return taken;
    const day = Math.floor(new Date(selectedDate).getTime() / 1000);
    for (const b of selectedShow.bookings) {
      if (b.showDate !== day || b.bookingStatus === 'CANCELLED') continue;
      for (const s of (b.seatsBooked as SeatWithPrice[]) ?? []) taken.add(s.seat);
    }
    return taken;
  }, [selectedShow, selectedDate]);

  const selected = useMemo(() => new Set(selectedSeats), [selectedSeats]);
  const chosen = useMemo(() => hall.seats.filter((s) => selected.has(s.id)), [hall, selected]);
  const total = chosen.reduce((sum, s) => sum + (prices?.[s.tier] ?? 0), 0);

  const [view, setView] = useState<'map' | '3d'>('map');
  const [camera, setCamera] = useState<CameraMode>('seat');
  const [opened3D, setOpened3D] = useState(false);
  const [eyeId, setEyeId] = useState(() => bestSeats(hall, 1, (id) => booked.has(id))[0]?.id ?? hall.seats[0]?.id);
  const [wide, setWide] = useState(false);
  const roomRef = useRef<HTMLElement>(null);
  const [heat, setHeat] = useState(false);
  // Ticket count follows the seats picked: clicking a seat never needs the
  // stepper first. The stepper only sets how many "Best seats" looks for.
  const [party, setParty] = useState(() => Math.min(MAX_PARTY, Math.max(2, selectedSeats.length)));
  const [lookToken, setLookToken] = useState(0);
  const [notice, setNotice] = useState('');
  const eye = hall.seats.find((s) => s.id === eyeId) ?? hall.seats[0];

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 2600);
    return () => clearTimeout(t);
  }, [notice]);

  // Real full screen where the browser allows it (it also escapes the page's
  // stacking contexts); a fixed overlay elsewhere, e.g. iPhone Safari.
  useEffect(() => {
    const sync = () => setWide(document.fullscreenElement === roomRef.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  useEffect(() => {
    if (document.fullscreenElement) return;
    document.body.style.overflow = wide ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [wide]);
  const toggleWide = () => {
    if (document.fullscreenElement) return void document.exitFullscreen();
    if (wide) return setWide(false);
    if (document.fullscreenEnabled && roomRef.current?.requestFullscreen) {
      roomRef.current.requestFullscreen().catch(() => setWide(true));
    } else setWide(true);
  };

  const toggle = useCallback(
    (seat: HallSeat) => {
      if (booked.has(seat.id)) return;
      setEyeId(seat.id);
      if (selected.has(seat.id)) {
        const next = selectedSeats.filter((id) => id !== seat.id);
        setSelectedSeats(next);
        setParty(Math.max(1, next.length));
        return;
      }
      if (selectedSeats.length >= MAX_PARTY) {
        setNotice(`You can book up to ${MAX_PARTY} seats at once.`);
        return;
      }
      const next = [...selectedSeats, seat.id];
      setSelectedSeats(next);
      setParty(next.length);
    },
    [booked, selected, selectedSeats, setSelectedSeats],
  );

  const changeParty = (next: number) => {
    const n = Math.max(1, Math.min(MAX_PARTY, next));
    setParty(n);
    // Fewer tickets than seats picked: drop the most recent picks.
    if (selectedSeats.length > n) setSelectedSeats(selectedSeats.slice(0, n));
  };

  const open3D = (mode: CameraMode = 'seat') => {
    setOpened3D(true);
    setCamera(mode);
    setView('3d');
  };

  const sitIn = useCallback((seat: HallSeat) => {
    setEyeId(seat.id);
    setCamera('seat');
  }, []);

  const free = useCallback((s?: HallSeat) => !!s && !booked.has(s.id), [booked]);

  const stepSeat = (dir: 1 | -1) => {
    const n = hall.seats.length;
    let i = hall.seats.indexOf(eye);
    for (let k = 0; k < n; k++) {
      i = (i + dir + n) % n;
      if (free(hall.seats[i])) return sitIn(hall.seats[i]);
    }
  };
  const stepRow = (dir: 1 | -1) => {
    for (let r = eye.row + dir; r >= 0 && r < hall.rows; r += dir) {
      const line = hall.seats.slice(r * SEATS_PER_ROW, (r + 1) * SEATS_PER_ROW).filter(free);
      if (line.length) return sitIn(line.sort((a, b) => Math.abs(a.x - eye.x) - Math.abs(b.x - eye.x))[0]);
    }
  };
  const jumpTo = (part: 'front' | 'middle' | 'back') => {
    const r = part === 'front' ? 0 : part === 'back' ? hall.rows - 1 : Math.floor(hall.rows * 0.6);
    const order = part === 'back' ? -1 : 1;
    for (let k = 0; k < hall.rows; k++) {
      const row = r + order * k;
      if (row < 0 || row >= hall.rows) break;
      const line = hall.seats.slice(row * SEATS_PER_ROW, (row + 1) * SEATS_PER_ROW).filter(free);
      if (line.length) return sitIn(line.sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0]);
    }
  };

  const findBest = () => {
    const group = bestSeats(hall, party, (id) => booked.has(id));
    if (!group.length) return setNotice('No seats are free for this show.');
    setSelectedSeats(group.map((s) => s.id));
    setParty(group.length);
    setEyeId(group[Math.floor((group.length - 1) / 2)].id);
    if (view === '3d') setCamera('seat');
    const labels = group.map((s) => s.label).join(', ');
    const together =
      group.every((s) => s.row === group[0].row) && group.every((s, i) => i === 0 || s.col === group[i - 1].col + 1);
    if (group.length < party) setNotice(`Only ${group.length} ${group.length === 1 ? 'seat is' : 'seats are'} free, so we picked ${group.length === 1 ? 'it' : 'those'}: ${labels}`);
    else if (!together) setNotice(`Best ${group.length} seats picked: ${labels}. They are not all together.`);
    else setNotice(`Best ${party === 1 ? 'seat' : `${party} together`}: ${labels}`);
  };

  // Keyboard: arrows move your seat in 3D, Escape steps back out.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, select, textarea, [role="grid"]')) return;
      if (e.key === 'Escape') {
        if (wide) setWide(false);
        else if (view === '3d') setView('map');
        return;
      }
      if (view !== '3d') return;
      const keys: Record<string, () => void> = {
        ArrowLeft: () => stepSeat(-1),
        ArrowRight: () => stepSeat(1),
        ArrowUp: () => stepRow(-1),
        ArrowDown: () => stepRow(1),
      };
      if (keys[e.key]) {
        e.preventDefault();
        keys[e.key]();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!selectedShow) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-[#15151b] p-8 text-center text-white">
        <p className="mb-4 text-white/70">Pick a showtime first.</p>
        <button onClick={() => setStep('DateBook')} className="rounded-xl bg-primary px-5 py-3 font-semibold">
          Choose a showtime
        </button>
      </div>
    );
  }

  const screenLabel = hall.screen.label;
  const genres = genreList(movie.genres).slice(0, 2);
  const eyeChosen = selected.has(eye.id);
  const worst = chosen.length ? chosen.reduce((a, b) => (b.view.score < a.view.score ? b : a)) : null;
  const average = chosen.length ? Math.round(chosen.reduce((t, s) => t + s.view.score, 0) / chosen.length) : 0;
  const dateLabel = selectedDate ? formatCinemaDate(Math.floor(new Date(selectedDate).getTime() / 1000)) : '';
  const canContinue = chosen.length > 0;

  const tab = (active: boolean) =>
    cn(
      'flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors sm:px-4',
      active ? 'bg-[#303038] text-white shadow-[0_1px_6px_#0006]' : 'text-[#bcbac3] hover:text-white',
    );
  const chip = 'rounded-full border border-white/10 bg-[#19191f] px-3 py-2 text-xs font-medium text-[#d9d7de] transition-colors hover:bg-[#2b2a31] hover:text-white disabled:opacity-40';

  return (
    <div className="mx-auto w-full max-w-[1500px] pb-24 text-[#faf8f9] lg:pb-0">
      <BookingSteps current={1} onStep={() => setStep('DateBook')} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)] lg:gap-7">
        <section ref={roomRef} className={cn('flex min-w-0 flex-col', wide && 'fixed inset-0 z-[1000] bg-[#09090d] p-2 sm:p-4')}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h1 className={cn('text-xl font-semibold tracking-tight sm:text-2xl', wide && 'hidden sm:block')}>Choose your seats</h1>
            <div className="flex items-center gap-2">
              <div className="flex gap-0.5 rounded-full border border-white/10 bg-[#121216]/90 p-1" role="group" aria-label="View">
                <button className={tab(view === 'map')} aria-pressed={view === 'map'} onClick={() => setView('map')}>
                  <LayoutGrid className="hidden h-4 w-4 xs:block" />
                  Seat map
                </button>
                <button className={tab(view === '3d')} aria-pressed={view === '3d'} onClick={() => open3D('seat')}>
                  <Eye className="hidden h-4 w-4 text-[#ff6075] xs:block" />
                  View from seat
                </button>
              </div>
              <button
                onClick={toggleWide}
                aria-pressed={wide}
                aria-label={wide ? 'Exit full screen' : 'Full screen'}
                className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-[#141419] text-[#d9d7de] hover:bg-[#35343b]"
              >
                {wide ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div
            className={cn(
              'relative isolate overflow-hidden rounded-3xl lg:[container-type:size] border border-white/[0.07] bg-[radial-gradient(ellipse_at_50%_0%,#d851242e,transparent_55%),#09090d]',
              wide
                ? 'min-h-0 flex-1'
                : view === 'map'
                  ? 'lg:h-[clamp(420px,calc(100svh-290px),760px)]'
                  : 'h-[clamp(380px,100vw,560px)] lg:h-[clamp(420px,calc(100svh-290px),760px)]',
            )}
          >
            {view === 'map' && (
              <SeatMap hall={hall} selected={selected} booked={booked} eyeId={eye.id} prices={prices} artUrl={movie.backdropUrl} heat={heat} onToggle={toggle} />
            )}

            {opened3D && (
              <div className={cn('absolute inset-0', view !== '3d' && 'invisible')} aria-hidden={view !== '3d'}>
                <SeatView3D
                  hall={hall}
                  eye={eye}
                  mode={camera}
                  selected={selected}
                  booked={booked}
                  artUrl={movie.backdropUrl}
                  title={movie.title}
                  prices={prices}
                  reducedMotion={reducedMotion}
                  lookToken={lookToken}
                  onPick={sitIn}
                />
                {/* What this seat is like, measured from the hall's real dimensions. */}
                {camera === 'seat' && (
                  <div className="pointer-events-none absolute left-3 top-3 w-[min(250px,calc(100%-24px))] rounded-2xl border border-white/10 bg-[#0b0b10]/75 p-3 backdrop-blur-md sm:left-4 sm:top-4 sm:p-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-sm font-bold"
                        style={{ background: `conic-gradient(${scoreColor(eye.view.score)} ${eye.view.score}%, #ffffff14 0)` }}
                        aria-hidden
                      >
                        <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-[#121217]">{eye.view.score}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-semibold leading-tight">
                          Seat {eye.label} <span className="text-xs font-medium" style={{ color: TIER_COLOR[eye.tier] }}>{TIER_NAME[eye.tier]}</span>
                        </p>
                        <p className="text-xs text-[#c9c7d0]">{eye.view.verdict}</p>
                      </div>
                    </div>
                    <dl className="mt-3 hidden grid-cols-3 gap-2 border-t border-white/10 pt-3 text-[11px] text-[#9895a2] xs:grid">
                      <div>
                        <dt>Screen fills</dt>
                        <dd className="text-sm font-semibold text-white">{Math.round(eye.view.screenAngle)}°</dd>
                      </div>
                      <div>
                        <dt>Distance</dt>
                        <dd className="text-sm font-semibold text-white">{eye.view.distance.toFixed(1)} m</dd>
                      </div>
                      <div>
                        <dt>Off centre</dt>
                        <dd className="text-sm font-semibold text-white">{Math.round(eye.view.offCentre)}°</dd>
                      </div>
                    </dl>
                  </div>
                )}
                {camera === 'overview' && (
                  <p className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-[#0b0b10]/75 px-4 py-2 text-xs text-[#d9d7de] backdrop-blur">
                    Click any free seat to sit there
                  </p>
                )}
              </div>
            )}

            <div role="status" aria-live="polite" className={cn('pointer-events-none absolute bottom-4 left-1/2 max-w-[90%] -translate-x-1/2 rounded-2xl bg-[#27262e] px-4 py-2 text-center text-xs text-white shadow-lg', !notice && 'hidden')}>
              {notice}
            </div>
          </div>

          {view === 'map' ? (
            <div className="flex min-h-[56px] flex-wrap items-center justify-center gap-x-5 gap-y-2 px-2 py-3 text-xs text-[#c9c7d0]">
              {heat ? (
                <span className="flex items-center gap-2">
                  Weaker view
                  <i className="h-2.5 w-28 rounded-full" style={{ background: `linear-gradient(90deg, ${scoreColor(15)}, ${scoreColor(55)}, ${scoreColor(100)})` }} />
                  Best view
                </span>
              ) : (
                TIERS.map((t) => (
                  <span key={t} className="flex items-center gap-1.5">
                    <i className="h-3 w-3 rounded" style={{ background: TIER_COLOR[t] }} />
                    {TIER_NAME[t]}
                    {prices && <small className="text-[#9895a2]">{prices[t]}</small>}
                  </span>
                ))
              )}
              <span className="flex items-center gap-1.5">
                <i className="h-3 w-3 rounded bg-[#ff4057]" />
                Selected
              </span>
              <span className="flex items-center gap-1.5">
                <i className="h-3 w-3 rounded bg-[#2c2b33]" />
                Taken
              </span>
              <button onClick={() => setHeat((h) => !h)} aria-pressed={heat} className={cn(chip, heat && 'border-[#ff4057]/50 text-[#ff8191]')}>
                <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                {heat ? 'Show prices' : 'Show best views'}
              </button>
              <button onClick={() => open3D('overview')} className={chip}>
                <Box className="mr-1 inline h-3.5 w-3.5" />
                See the hall in 3D
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2 px-1 py-3">
              <button onClick={() => stepSeat(-1)} className={chip} aria-label="Previous free seat">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <strong className="min-w-[2.5rem] text-center text-[15px]">{eye.label}</strong>
              <button onClick={() => stepSeat(1)} className={chip} aria-label="Next free seat">
                <ChevronRight className="h-4 w-4" />
              </button>
              <span className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />
              {(['front', 'middle', 'back'] as const).map((p) => (
                <button key={p} onClick={() => jumpTo(p)} className={cn(chip, 'capitalize')}>
                  {p}
                </button>
              ))}
              <button onClick={() => setCamera(camera === 'overview' ? 'seat' : 'overview')} className={cn(chip, camera === 'overview' && 'border-[#ff4057]/50 text-[#ff8191]')}>
                Hall overview
              </button>
              <button onClick={() => setLookToken((n) => n + 1)} className={chip} aria-label="Look at the screen again">
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => toggle(eye)}
                className={cn(
                  'rounded-full px-4 py-2 text-xs font-semibold transition-colors',
                  eyeChosen ? 'border border-[#ff4057]/50 bg-[#ff40571a] text-[#ff8191]' : 'bg-primary text-white hover:bg-dark-primary',
                )}
              >
                {eyeChosen ? `Remove ${eye.label}` : `Add ${eye.label}${prices ? ` · ${rs(prices[eye.tier])}` : ''}`}
              </button>
              <small className="w-full text-center text-[11px] text-[#8f8d9a]">Drag to look around · arrow keys change seat · click a seat to sit there</small>
            </div>
          )}
        </section>

        <aside className="grid w-full min-w-0 content-start gap-5 self-start rounded-[22px] border border-white/[0.08] bg-[#15151b]/95 p-5 shadow-[0_15px_45px_#0003] backdrop-blur sm:p-6 lg:sticky lg:top-24">
          <div className="flex gap-4">
            {movie.posterUrl && (
              <Image src={movie.posterUrl} alt="" width={84} height={118} className="h-[118px] w-[84px] shrink-0 rounded-lg object-cover shadow-[0_6px_20px_#0007]" />
            )}
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold leading-tight tracking-tight">{movie.title}</h2>
              <p className="mb-3 mt-1 text-[13px] text-[#a8a6b2]">{[...genres, formatRuntime(movie.duration), movie.language].filter(Boolean).join(' · ')}</p>
              <div className="flex flex-wrap gap-1.5">
                {[screenLabel, movie.ageRating].filter(Boolean).map((b) => (
                  <span key={b} className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-[#dad8df]">
                    {b}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 border-y border-white/10 py-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="flex min-w-0 items-center gap-2.5 font-medium">
                <MapPin className="h-4 w-4 text-[#a8a6b2]" />
                {`Hall ${selectedShow.screen?.screenNumber ?? ''} · ${screenLabel}`}
              </span>
              <button onClick={() => setStep('DateBook')} className="shrink-0 text-xs font-medium text-[#ff7182] hover:text-[#ff9aa6]">
                Change showtime
              </button>
            </div>
            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-medium">
              <CalendarDays className="h-4 w-4 text-[#a8a6b2]" />
              {dateLabel}
              <Clock className="ml-3 h-4 w-4 text-[#a8a6b2]" />
              {formatCinemaTime(selectedShow.showTime)}
            </span>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2.5">
              <strong className="min-w-0">
                Your seats{chosen.length > 0 && <span className="font-normal text-[#a8a6b2]"> {chosen.length} selected</span>}
              </strong>
              <div className="flex shrink-0 items-center rounded-full border border-white/10 text-xs">
                <button onClick={() => changeParty(party - 1)} disabled={party <= 1} className="grid h-8 w-7 place-items-center text-[#bcbac3] hover:text-white disabled:opacity-30" aria-label="One ticket fewer">
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="whitespace-nowrap px-1 text-center font-semibold" aria-live="polite">
                  {`${party} ${party === 1 ? 'ticket' : 'tickets'}`}
                </span>
                <button onClick={() => changeParty(party + 1)} disabled={party >= MAX_PARTY} className="grid h-8 w-7 place-items-center text-[#bcbac3] hover:text-white disabled:opacity-30" aria-label="One ticket more">
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button onClick={findBest} className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-r-full border-l border-white/10 pl-2.5 pr-3 font-semibold text-white hover:bg-white/5">
                  <Sparkles className="h-3.5 w-3.5 text-[#ff6075]" />
                  Best seats
                </button>
              </div>
            </div>
            <div className="mt-3 flex min-h-[36px] flex-wrap items-center gap-2 text-[13px] text-[#a8a6b2]">
              {chosen.length === 0 && 'Tap seats on the map, or let us find the best ones.'}
              {chosen.map((s) => (
                <span key={s.id} className="flex items-center overflow-hidden rounded-lg border border-[#ff40574a] bg-[#ff40571b] text-[#ff8191]">
                  <button
                    onClick={() => {
                      setEyeId(s.id);
                      open3D('seat');
                    }}
                    className="px-2.5 py-1.5 font-semibold hover:text-white"
                    aria-label={`See the view from ${s.label}`}
                  >
                    {s.label}
                  </button>
                  <button onClick={() => toggle(s)} className="py-1.5 pr-2 hover:text-white" aria-label={`Remove ${s.label}`}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {chosen.length > 0 && (
            <div className="grid gap-2 text-[13px] text-[#c1bfcb]">
              {TIERS.map((t) => {
                const n = chosen.filter((s) => s.tier === t).length;
                return n ? (
                  <div key={t} className="flex justify-between">
                    <span>
                      {TIER_NAME[t]} × {n}
                    </span>
                    {prices && rs(n * prices[t])}
                  </div>
                ) : null;
              })}
              <div className="flex items-baseline justify-between gap-3">
                <span className="shrink-0">View quality</span>
                <span className="min-w-0 text-right" style={{ color: scoreColor(average) }}>
                  {average}/100{worst && worst.view.score < 60 ? ` · ${worst.label} ${worst.view.verdict.toLowerCase()}` : ''}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-baseline justify-between border-t border-dashed border-white/20 pt-4" aria-live="polite">
            <span>Total</span>
            <b className="text-2xl tracking-tight">{rs(total)}</b>
          </div>
          <button
            onClick={() => setStep('Payment')}
            disabled={!canContinue}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 font-semibold text-white shadow-lg shadow-primary/25 transition hover:-translate-y-0.5 hover:bg-dark-primary disabled:translate-y-0 disabled:opacity-40"
          >
            Continue to payment
            {canContinue && <ArrowRight className="h-4 w-4" />}
          </button>
        </aside>
      </div>

      {/* Phones: keep the total and the next step in reach while picking seats. */}
      {chosen.length > 0 && !wide && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex items-center gap-3 border-t border-white/10 bg-[#0d0d12]/95 px-4 py-3 backdrop-blur-lg lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-[#a8a6b2]">{chosen.map((s) => s.label).join(', ')}</p>
            <p className="font-semibold">{rs(total)}</p>
          </div>
          <button onClick={() => setStep('Payment')} disabled={!canContinue} className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default BookingHall;
