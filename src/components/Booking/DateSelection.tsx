import { ArrowRight, Box, Monitor, Timer } from 'lucide-react';
import DateTimeSelector from '../Show/DateTimeSelector';
import ShowInfo from '../Show/showInfo';
import React, { useEffect, useRef, useState } from 'react';
import { cn, SCREEN_TYPES, getScreenTypeDisplayName } from '@/lib/utils';
import { useBooking } from '@/context/bookingContext';
import { useSession } from 'next-auth/react';
import toast from 'react-hot-toast';
import { MovieWithShows, Show, ScreenType } from '@/types/movie';
import BookingSteps from './BookingSteps';

interface DateRange {
  date: Date;
  isSelected: boolean;
  isToday: boolean;
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** The show's time of day, moved onto `date`. */
const atDay = (showTime: number, date: Date) => {
  const t = new Date(showTime * 1000);
  const d = new Date(date);
  d.setHours(t.getHours(), t.getMinutes(), 0, 0);
  return d;
};

const DateSelection = ({ movie }: { movie: MovieWithShows }) => {
  const { setStep, setSelectedShow, selectedDate, setSelectedDate } = useBooking();
  const { status: sessionStatus } = useSession();
  const [dateRange, setDateRange] = useState<DateRange[]>([]);
  const [availableShows, setAvailableShows] = useState<Show[]>([]);
  const [selectedTime, setSelectedTime] = useState<number>();
  const [selectedScreenType, setSelectedScreenType] = useState<string>('STANDARD');
  const [error, setError] = useState('');
  const [availableScreenTypes, setAvailableScreenTypes] = useState<ScreenType[]>([]);

  // Every day from today on that falls inside at least one show's run.
  useEffect(() => {
    if (!movie?.shows.length) return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = new Set<number>();
    for (const show of movie.shows) {
      const start = new Date(show.startDate * 1000);
      const end = new Date(show.endDate * 1000);
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      for (const d = new Date(Math.max(start.getTime(), today.getTime())); d <= end; d.setDate(d.getDate() + 1)) days.add(d.getTime());
    }
    setDateRange(
      [...days]
        .sort((a, b) => a - b)
        .map((t) => {
          const date = new Date(t);
          return { date, isSelected: !!selectedDate && sameDay(date, selectedDate), isToday: t === today.getTime() };
        }),
    );
  }, [movie, selectedDate]);

  // Formats this film is playing in; fall back to the first one available.
  useEffect(() => {
    if (!movie) return;
    const types = [...new Set(movie.shows.map((s) => s.screen?.type).filter(Boolean))] as ScreenType[];
    setAvailableScreenTypes(types);
    if (types.length && !types.includes(selectedScreenType as ScreenType)) setSelectedScreenType(types[0]);
  }, [movie, selectedScreenType]);

  const updateAvailableShows = (date: Date | null, screenType: string) => {
    if (!date || !movie) return setAvailableShows([]);
    const day = new Date(date);
    day.setHours(0, 0, 0, 0);
    const now = Date.now();
    const shows = movie.shows
      .filter((show) => {
        if (show.screen?.type !== screenType) return false;
        const start = new Date(show.startDate * 1000).setHours(0, 0, 0, 0);
        const end = new Date(show.endDate * 1000).setHours(23, 59, 59, 999);
        if (day.getTime() < start || day.getTime() > end) return false;
        // Today, only shows that haven't started.
        return atDay(show.showTime, day).getTime() > now;
      })
      .map((show) => ({ ...show, showTime: Math.floor(atDay(show.showTime, day).getTime() / 1000) }))
      .sort((a, b) => a.showTime - b.showTime);
    setAvailableShows(shows);
    setError(shows.length ? '' : `No ${getScreenTypeDisplayName(screenType)} shows left on this day. Try another day or format.`);
  };

  useEffect(() => {
    if (selectedDate) updateAvailableShows(selectedDate, selectedScreenType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, selectedScreenType]);

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setError('');
    setSelectedTime(undefined);
    updateAvailableShows(date, selectedScreenType);
  };

  // Open on the first day that still has a showtime, instead of an empty
  // "select a date" prompt.
  const autoPicked = useRef(false);
  useEffect(() => {
    if (autoPicked.current || selectedDate || movie?.status !== 'ACTIVE' || !dateRange.length) return;
    const now = Date.now();
    const hasShowOn = (day: Date) =>
      movie.shows.some((show) => {
        if (show.screen?.type && show.screen.type !== selectedScreenType) return false;
        const start = new Date(show.startDate * 1000);
        start.setHours(0, 0, 0, 0);
        if (day < start || day > new Date(show.endDate * 1000)) return false;
        return atDay(show.showTime, day).getTime() > now;
      });
    autoPicked.current = true;
    handleDateSelect((dateRange.find((d) => hasShowOn(d.date)) ?? dateRange[0]).date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange]);

  const handleScreenTypeChange = (screenType: string) => {
    setSelectedScreenType(screenType);
    setSelectedTime(undefined);
    if (selectedDate) updateAvailableShows(selectedDate, screenType);
  };

  const handleBook = () => {
    // Browsing is open to everyone; choosing seats needs an account.
    if (sessionStatus === 'unauthenticated') {
      toast('Sign in (or use the demo account) to choose your seats');
      window.location.href = `/auth?callbackUrl=${encodeURIComponent(window.location.pathname)}`;
      return;
    }
    // Shows listed for the chosen date carry that date's showTime.
    const show = availableShows.find((s) => s.screen?.type === selectedScreenType && s.showTime === selectedTime);
    if (show) setSelectedShow(show);
    setStep('SeatBook');
  };

  const pill = (active: boolean) =>
    cn(
      'rounded-full border px-5 py-2.5 text-sm font-semibold transition',
      active ? 'border-primary bg-primary text-white shadow-lg shadow-primary/25' : 'border-white/10 bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white',
    );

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
                  Format
                </h3>
                <div className="flex flex-wrap gap-2">
                  {availableScreenTypes.length ? (
                    SCREEN_TYPES.filter((s) => availableScreenTypes.includes(s.type as ScreenType)).map((s) => (
                      <button key={s.screenId} onClick={() => handleScreenTypeChange(s.type)} aria-pressed={selectedScreenType === s.type} className={pill(selectedScreenType === s.type)}>
                        {s.displayName}
                      </button>
                    ))
                  ) : (
                    <p className="text-sm text-white/50">No formats scheduled yet.</p>
                  )}
                </div>
              </div>

              <DateTimeSelector
                dateRange={dateRange}
                availableShows={availableShows}
                selectedDate={selectedDate}
                selectedTime={selectedTime}
                onDateSelect={handleDateSelect}
                onTimeSelect={(t) => {
                  setSelectedTime(t);
                  setError('');
                }}
              />

              {error && <p className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/65">{error}</p>}

              <div className="mt-7 flex flex-col-reverse items-stretch gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 text-sm text-white/55">
                  <Box className="h-4 w-4 text-primary" />
                  Next: pick seats and see the view from each one in 3D.
                </p>
                <button
                  onClick={handleBook}
                  disabled={!selectedTime}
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
              <p className="mt-1 text-white/60">Showtimes open closer to release. Add it to your watchlist so you don&apos;t miss it.</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default DateSelection;
