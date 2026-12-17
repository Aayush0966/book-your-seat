'use client';
import { useState } from 'react';
import Image from 'next/image';
import { Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import { MovieWithShows } from '@/types/movie';
import { formatReleaseDate, formatRuntime, genreList, nameList } from '@/lib/movieFormat';
import { useWatchlist } from '@/lib/useWatchlist';
import { cn } from '@/lib/utils';

/** Poster and facts about the film, beside the showtime picker. */
const ShowInfo = ({ movie }: { movie: MovieWithShows }) => {
  const { has, toggle } = useWatchlist();
  const [more, setMore] = useState(false);
  const saved = movie.id ? has(movie.id) : false;
  const allCast = nameList(movie.casts);
  const cast = allCast.slice(0, 6);
  const upcoming = movie.status === 'UPCOMING';
  const facts = [
    movie.ageRating,
    formatRuntime(movie.duration),
    // Coming-soon films show their full release date (with year), others just the year.
    upcoming ? `Releases ${formatReleaseDate(movie.releaseDate)}` : new Date(movie.releaseDate * 1000).getFullYear(),
    movie.language,
  ].filter(Boolean);

  return (
    <aside className="grid grid-cols-[112px_minmax(0,1fr)] gap-x-5 gap-y-5 self-start sm:grid-cols-[150px_minmax(0,1fr)] lg:sticky lg:top-28 lg:block">
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-white/10 shadow-2xl shadow-black/60">
        {movie.posterUrl && <Image src={movie.posterUrl} alt={`${movie.title} poster`} fill priority sizes="(min-width: 1024px) 340px, 150px" className="object-cover" />}
        {movie.id && (
          <button
            onClick={() => {
              const now = toggle(movie.id!);
              toast.success(now ? 'Added to your watchlist' : 'Removed from your watchlist');
            }}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from watchlist' : 'Add to watchlist'}
            className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-black/45 backdrop-blur transition hover:bg-black/65 lg:right-3 lg:top-3 lg:h-10 lg:w-10"
          >
            <Heart className={cn('h-4 w-4 lg:h-5 lg:w-5', saved ? 'fill-primary text-primary' : 'text-white')} />
          </button>
        )}
      </div>

      <div className="min-w-0 lg:mt-6">
        <h1 className="text-2xl font-black leading-tight tracking-tight sm:text-3xl lg:text-4xl">{movie.title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-white/65">
          {facts.map((f, i) => (
            <span key={i} className={cn(i === 0 && 'rounded border border-white/30 px-1.5 py-0.5 text-xs font-bold text-white/85')}>
              {f}
            </span>
          ))}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {genreList(movie.genres).map((g) => (
            <span key={g} className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-white/80">
              {g}
            </span>
          ))}
        </div>
      </div>

      <div className="col-span-2 space-y-5 text-sm lg:mt-6">
        {!movie.description && <p className="italic text-white/50">Plot details haven&apos;t been announced yet.</p>}
        {movie.description && (
          <div>
            <p className={cn('leading-relaxed text-white/70', !more && 'line-clamp-4')}>{movie.description}</p>
            {movie.description.length > 220 && (
              <button onClick={() => setMore((m) => !m)} className="mt-1 text-xs font-semibold text-primary hover:text-[#ff7a6b]">
                {more ? 'Show less' : 'Read more'}
              </button>
            )}
          </div>
        )}
        {movie.director && (
          <p>
            <span className="text-white/45">Director </span>
            <span className="font-medium">{movie.director}</span>
          </p>
        )}
        {cast.length > 0 && (
          <p className="break-words leading-relaxed">
            <span className="text-white/45">Cast </span>
            <span className="text-white/80">
              {cast.join(', ')}
              {allCast.length > cast.length && ` and ${allCast.length - cast.length} more`}
            </span>
          </p>
        )}
      </div>
    </aside>
  );
};

export default ShowInfo;
