import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowLeft, ArrowRight, CalendarDays, Clock3, Monitor } from 'lucide-react';
import Link from 'next/link';
import { useBooking } from '@/context/bookingContext';
import { formatReleaseDate, formatRuntime, genreList } from '@/lib/movieFormat';
import { DAY_SECONDS, runsOnDay, showTimeOnDay, startOfShowDay } from '@/lib/showSchedule';
import { formatTime, getScreenTypeDisplayName } from '@/lib/utils';
import { screenPrices } from '@/lib/seating';
import type { MovieWithShows, Show } from '@/types/movie';

const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });

export default function DateSelection({ movie }: { movie: MovieWithShows }) {
  const { setStep, selectedShow, setSelectedShow, selectedDate, setSelectedDate } = useBooking();
  const { status } = useSession();
  const router = useRouter();
  const [screenType, setScreenType] = useState(selectedShow?.screen?.type);
  const [showId, setShowId] = useState(selectedShow?.id);
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const today = startOfShowDay(now);
  const shows = movie.shows.filter((show) => show.screen && screenPrices(show.pricing, show.screenId));
  const availableDays = new Set<number>();

  for (const show of shows) {
    const lastDay = startOfShowDay(show.endDate);
    for (let day = Math.max(today, startOfShowDay(show.startDate)); day <= lastDay; day += DAY_SECONDS) {
      if (showTimeOnDay(show.showTime, day) > now) availableDays.add(day);
    }
  }

  const dates = [...availableDays].sort((a, b) => a - b);
  const savedDay = selectedDate ? selectedDate.getTime() / 1000 : undefined;
  const day = savedDay !== undefined && availableDays.has(savedDay) ? savedDay : dates[0];
  const times = shows
    .filter((show) => day !== undefined && runsOnDay(show, day))
    .map((show) => ({ ...show, showTime: showTimeOnDay(show.showTime, day) }))
    .filter((show) => show.showTime > now)
    .sort((a, b) => a.showTime - b.showTime);
  const formats = [...new Set(times.map((show) => show.screen!.type))];
  const format = screenType && formats.includes(screenType) ? screenType : formats[0];
  const visible = times.filter((show) => show.screen?.type === format);
  const selected = visible.find((show) => show.id === showId);

  function chooseSeats(show: Show) {
    if (status === 'unauthenticated') {
      const callbackUrl = `/show/${movie.id}?day=${day}&show=${show.id}`;
      router.push(`/auth?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }
    setSelectedDate(new Date(day * 1000));
    setSelectedShow(show);
    setStep('SeatBook');
  }

  return (
    <div className="cinema-wrap py-8 sm:py-11">
      <Link href="/home#movies" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={16} /> All movies</Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)] lg:gap-12">
        <section aria-label="Film details">
          <div className="flex items-start gap-4 sm:gap-6">
            <div className="relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-panel sm:w-36">
              <Image src={movie.posterUrl} alt="" fill sizes="144px" className="object-cover" />
            </div>
            <div className="min-w-0 py-1">
              <p className="cinema-kicker">{movie.status === 'ACTIVE' ? 'Now showing' : movie.status === 'UPCOMING' ? 'Coming soon' : 'Past release'}</p>
              <h1 className="display-type mt-2 break-words text-5xl leading-[.92] sm:text-6xl">{movie.title}</h1>
              <div className="mt-4 flex flex-wrap gap-x-2 gap-y-1 text-sm text-muted">
                {[movie.ageRating, formatRuntime(movie.duration), movie.language].filter(Boolean).join(' · ')}
              </div>
              <p className="mt-2 text-sm text-muted">{genreList(movie.genres).join(' / ')}</p>
            </div>
          </div>
          <p className="mt-6 max-w-lg text-sm leading-7 text-muted">{movie.description}</p>
          <dl className="mt-5 max-w-lg space-y-3 border-t border-line pt-5 text-sm">
            {movie.director && <div className="grid grid-cols-[75px_1fr] gap-3"><dt className="text-muted">Director</dt><dd>{movie.director}</dd></div>}
            {Array.isArray(movie.casts) && movie.casts.length > 0 && <div className="grid grid-cols-[75px_1fr] gap-3"><dt className="text-muted">Cast</dt><dd>{movie.casts.join(', ')}</dd></div>}
          </dl>
        </section>

        <section className="cinema-panel min-w-0 self-start p-4 sm:p-7" aria-labelledby="showtimes">
          <h2 id="showtimes" className="display-type text-4xl">Showtimes</h2>
          {movie.status !== 'ACTIVE' || !dates.length ? (
            <p className="mt-4 text-sm text-muted">
              {movie.status === 'UPCOMING' ? `Opens ${formatReleaseDate(movie.releaseDate)}. Showtimes will appear when booking opens.` : 'There are no upcoming showtimes for this film.'}
            </p>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted">All times are in UTC.</p>
              <fieldset className="mt-6">
                <legend className="flex items-center gap-2 text-sm font-bold"><CalendarDays size={16} className="text-primary" /> Date</legend>
                <div className="mt-3 flex gap-2 overflow-x-auto p-1">
                  {dates.map((date) => {
                    const value = new Date(date * 1000);
                    return (
                      <button key={date} type="button" aria-pressed={date === day} onClick={() => { setSelectedDate(value); setShowId(undefined); }} className="cinema-option grid min-w-[65px] shrink-0 justify-items-center py-2.5">
                        <span className="text-xs">{date === today ? 'Today' : weekday.format(value)}</span>
                        <span className="text-lg">{value.getUTCDate()}</span>
                        <span className="text-xs">{month.format(value)}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <fieldset className="mt-5 border-t border-line pt-4">
                <legend className="flex items-center gap-2 pr-3 text-sm font-bold"><Monitor size={16} className="text-primary" /> Screen format</legend>
                <div className="flex flex-wrap gap-2">
                  {formats.map((type) => <button key={type} type="button" aria-pressed={type === format} className="cinema-option" onClick={() => { setScreenType(type); setShowId(undefined); }}>{getScreenTypeDisplayName(type)}</button>)}
                </div>
              </fieldset>
              <fieldset className="mt-5 border-t border-line pt-4">
                <legend className="flex items-center gap-2 pr-3 text-sm font-bold"><Clock3 size={16} className="text-primary" /> Time</legend>
                <div className="flex flex-wrap gap-2">
                  {visible.map((show) => (
                    <button type="button" key={show.id} aria-pressed={show.id === selected?.id} className="cinema-option" onClick={() => setShowId(show.id)}>
                      {formatTime(show.showTime)}<span className="ml-2 text-xs text-muted">Screen {show.screen?.screenNumber}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <button type="button" disabled={!selected || status === 'loading'} onClick={() => selected && chooseSeats(selected)} className="cinema-button cinema-button-primary mt-6 w-full justify-between">
                Choose seats <ArrowRight size={18} />
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
