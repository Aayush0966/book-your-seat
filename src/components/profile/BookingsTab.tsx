import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight, Clock, Film, Ticket } from 'lucide-react';
import type { Booking } from '@/types/movie';
import { cn } from '@/lib/utils';
import { formatShowDate, formatShowTime, npr, seatLabels, showStart } from './bookingInfo';

const PAGE = 6;

const STATUS: Record<Booking['bookingStatus'], string> = {
  CONFIRMED: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  PENDING: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
  CANCELLED: 'border-white/10 bg-white/5 text-white/50',
};

const BookingsTab = ({ bookings, empty }: { bookings: Booking[]; empty: string }) => {
  const [shown, setShown] = useState(PAGE);

  if (!bookings.length) {
    return (
      <div className="rounded-3xl border border-dashed border-white/10 px-6 py-16 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/5">
          <Ticket className="h-6 w-6 text-white/40" />
        </span>
        <p className="mt-4 font-semibold">{empty}</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-white/55">Pick a film, choose your seats and your tickets will show up here.</p>
        <Link
          href="/home#movies"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:bg-dark-primary"
        >
          <Film className="h-4 w-4" />
          Browse movies
        </Link>
      </div>
    );
  }

  return (
    <div>
      <ul className="grid gap-3 md:grid-cols-2">
        {bookings.slice(0, shown).map((b) => {
          const start = showStart(b);
          const seats = seatLabels(b);
          const movie = b.show?.movie;
          return (
            <li key={b.id}>
              <Link
                href={`/booking/${b.id}`}
                className={cn(
                  'group flex gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-white/20 hover:bg-white/[0.06]',
                  b.bookingStatus === 'CANCELLED' && 'opacity-60',
                )}
              >
                <div className="relative h-[104px] w-[72px] shrink-0 overflow-hidden rounded-lg bg-white/5">
                  {movie?.posterUrl && <Image src={movie.posterUrl} alt="" fill sizes="72px" className="object-cover" />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 font-semibold">{movie?.title ?? 'Movie'}</h3>
                    <span className={cn('shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize', STATUS[b.bookingStatus])}>
                      {b.bookingStatus.toLowerCase()}
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-white/60">
                    <Clock className="h-3.5 w-3.5" />
                    {formatShowDate(start)} · {formatShowTime(start)}
                  </p>
                  <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                    <div className="flex flex-wrap gap-1">
                      {seats.slice(0, 5).map((s) => (
                        <span key={s} className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[11px] font-semibold text-white/80">
                          {s}
                        </span>
                      ))}
                      {seats.length > 5 && <span className="text-[11px] text-white/50">+{seats.length - 5}</span>}
                    </div>
                    <span className="flex items-center gap-1 text-sm font-semibold">
                      {npr(b.totalPrice)}
                      <ChevronRight className="h-4 w-4 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white" />
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {shown < bookings.length && (
        <div className="mt-6 text-center">
          <button
            onClick={() => setShown((n) => n + PAGE)}
            className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold transition hover:bg-white/10"
          >
            Show {Math.min(PAGE, bookings.length - shown)} more
          </button>
        </div>
      )}
    </div>
  );
};

export default BookingsTab;
