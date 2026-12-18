import { ArrowRight, Box, Monitor, Timer } from 'lucide-react';
import DateTimeSelector from '../Show/DateTimeSelector';
import ShowInfo from '../Show/showInfo';
import React, { useMemo, useState } from 'react';
import { cn, SCREEN_TYPES, getScreenTypeDisplayName } from '@/lib/utils';
import { useBooking } from '@/context/bookingContext';
import { useSession } from 'next-auth/react';
import toast from 'react-hot-toast';
import { MovieWithShows, Show, ScreenType } from '@/types/movie';
import BookingSteps from './BookingSteps';
import { cinemaDayStart, DAY_SEC, nowSec, onCinemaDay } from '@/lib/cinemaTime';
import { formatRs, pricesForShow } from '@/lib/pricing';
import { formatReleaseDate } from '@/lib/movieFormat';

/** Cinema days (Unix seconds at Nepal midnight) a show row runs on, from today. */
const showDays = (show: Show, today: number) => {
  const days: number[] = [];
  for (let d = Math.max(cinemaDayStart(show.startDate), today); d <= cinemaDayStart(show.endDate); d += DAY_SEC) days.push(d);
  return days;
};

const DateSelection = ({ movie }: { movie: MovieWithShows }) => {
  const { setStep, selectedShow, setSelectedShow, selectedDate, setSelectedDate, format, setFormat, setSelectedSeats, saveDraft } = useBooking();
  const { status: sessionStatus } = useSession();
  const [selectedTime, setSelectedTime] = useState<number | undefined>(selectedShow?.showTime);

  const today = cinemaDayStart(nowSec());
  const dayOf = (d: Date | null) => (d ? cinemaDayStart(Math.floor(d.getTime() / 1000)) : null);
  const selectedDay = dayOf(selectedDate);

  // Formats this film is playing in, in Standard → 3D → IMAX order.
  const formats = useMemo(() => {
    const types = new Set(movie.shows.map((s) => s.screen?.type).filter(Boolean));
    return SCREEN_TYPES.filter((s) => types.has(s.type as ScreenType));
  }, [movie]);
  const activeFormat = format && formats.some((f) => f.type === format) ? format : formats[0]?.type ?? null;

  // Showtimes for a format on a day, with the time moved onto that day.
  const showsOn = (day: number | null, screenType: string | null) => {
    if (day == null || !screenType) return [];
    const now = nowSec();
    return movie.shows
      .filter((show) => show.screen?.type === screenType && showDays(show, today).includes(day))
      .map((show) => ({ ...show, showTime: onCinemaDay(show.showTime, day) }))
      .filter((show) => show.showTime > now)
      .sort((a, b) => a.showTime - b.showTime);
  };

  // Days from today that still have a showtime in the chosen format.
  const availableDays = useMemo(() => {
    const days = new Set<number>();
    movie.shows.forEach((show) => {
      if (show.screen?.type === activeFormat) showDays(show, today).forEach((d) => days.add(d));
    });
    return [...days].filter((d) => showsOn(d, activeFormat).length > 0).sort((a, b) => a - b);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movie, activeFormat, today]);

  // Open on the first day with a showtime instead of an empty prompt, and
  // move off a saved day that no longer has shows in this format. Derived
  // during render rather than synced into context by an effect; the chosen
  // day is written back to context in handleBook.
  const effectiveDay =
    selectedDay != null && availableDays.includes(selectedDay)
      ? selectedDay
      : movie.status === 'ACTIVE'
        ? (availableDays[0] ?? selectedDay)
        : selectedDay;
  const dateRange = availableDays.map((d) => ({ date: new Date(d * 1000), isSelected: d === effectiveDay, isToday: d === today }));

  const availableShows = showsOn(effectiveDay, activeFormat);
  // A time picked for another day or format no longer counts.
  const effectiveTime = availableShows.some((s) => s.showTime === selectedTime) ? selectedTime : undefined;
  const error =
    effectiveDay != null && !availableShows.length
      ? `No ${getScreenTypeDisplayName(activeFormat ?? '')} shows left on this day. Try another day or format.`
      : '';

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setSelectedTime(undefined);
  };

  const handleFormatChange = (screenType: string) => {
    setFormat(screenType);
    setSelectedTime(undefined);
  };

  const handleBook = () => {
    const show = availableShows.find((s) => s.showTime === effectiveTime);
    if (!show) return;
    // A different showtime means a different hall map: start the seats afresh.
    if (!selectedShow || selectedShow.id !== show.id || selectedShow.showTime !== show.showTime) setSelectedSeats([]);
    if (effectiveDay != null && effectiveDay !== selectedDay) setSelectedDate(new Date(effectiveDay * 1000));
    setSelectedShow(show);

    // Browsing is open to everyone; choosing seats needs an account. Save the
    // choice first so it's all still here after signing in.
    if (sessionStatus === 'unauthenticated') {
      saveDraft({ format: activeFormat, date: effectiveDay, showId: show.id, showTime: show.showTime, seats: [] });
      toast('Sign in (or use the demo account) to choose your seats');
      const back = `/show/${movie.id}?step=seats`;
      window.location.assign(`/auth?callbackUrl=${encodeURIComponent(back)}`);
      return;
    }
    setStep('SeatBook');
  };

  const pill = (active: boolean) =>
    cn(
      'flex flex-col items-start rounded-2xl border px-5 py-2.5 text-left text-sm font-semibold transition',
      active ? 'border-primary bg-primary text-white shadow-lg shadow-primary/25' : 'border-white/10 bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white',
    );

  // Lowest seat price per format, so the price is visible before choosing seats.
  const fromPrice = (screenType: string) => {
    const prices = pricesForShow(movie.shows.find((s) => s.screen?.type === screenType));
    return prices ? Math.min(prices.platinum, prices.gold, prices.silver) : null;
  };
  const hallOf = (screenType: string) => movie.shows.find((s) => s.screen?.type === screenType)?.screen?.screenNumber;

  if (!movie) return null;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <BookingSteps current={0} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-10">
        <ShowInfo movie={movie} />

        <div className="min-w-0 space-y-5">
          {movie.status === 'ACTIVE' ? (
            <section className="rounded-3xl border border-white/10 bg-[#15151b]/90 p-5 backdrop-blur sm:p-7">
              <h2 className="text-xl font-bold">Pick a showtime</h2>

              <div className="mt-6">
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/45">
                  <Monitor className="h-3.5 w-3.5" />
                  Format and hall
                </h3>
                <div className="flex flex-wrap gap-2">
                  {formats.length ? (
                    formats.map((s) => {
                      const price = fromPrice(s.type);
                      const hall = hallOf(s.type);
                      return (
                        <button key={s.type} onClick={() => handleFormatChange(s.type)} aria-pressed={activeFormat === s.type} className={pill(activeFormat === s.type)}>
                          {s.displayName}
                          <span className={cn('text-xs font-normal', activeFormat === s.type ? 'text-white/80' : 'text-white/50')}>
                            {[hall ? `Hall ${hall}` : null, price ? `from ${formatRs(price)}` : null].filter(Boolean).join(' · ')}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <p className="text-sm text-white/50">No formats scheduled yet.</p>
                  )}
                </div>
              </div>

              <DateTimeSelector
                dateRange={dateRange}
                availableShows={availableShows}
                selectedDate={effectiveDay != null ? new Date(effectiveDay * 1000) : selectedDate}
                selectedTime={effectiveTime}
                onDateSelect={handleDateSelect}
                onTimeSelect={(t) => setSelectedTime(t)}
              />

              {error && <p className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/65">{error}</p>}

              <div className="mt-7 flex flex-col-reverse items-stretch gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 text-sm text-white/55">
                  <Box className="h-4 w-4 text-primary" />
                  Next: pick seats and see the view from each one in 3D.
                </p>
                <button
                  onClick={handleBook}
                  disabled={!effectiveTime}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 font-semibold text-white shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 hover:bg-dark-primary disabled:translate-y-0 disabled:opacity-40"
                >
                  Choose seats
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </section>
          ) : (
            <section className="rounded-3xl border border-white/10 bg-[#15151b]/90 p-8 text-center backdrop-blur">
              <Timer className="mx-auto h-8 w-8 text-primary" />
              <h2 className="mt-3 text-xl font-bold">Coming soon</h2>
              <p className="mt-1 text-white/60">
                {`Opens ${formatReleaseDate(movie.opensAt ?? movie.releaseDate)}. `}
                Showtimes open closer to release. Add it to your watchlist so you don&apos;t miss it.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default DateSelection;
