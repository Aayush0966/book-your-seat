'use client'
import Image from 'next/image';
import Link from 'next/link';
import { Heart, ArrowUpRight, CalendarDays } from 'lucide-react';
import toast from 'react-hot-toast';
import { Movie } from '@/types/movie';
import { daysUntil, formatReleaseDate, formatRuntime, genreList } from '@/lib/movieFormat';
import { useWatchlist } from '@/lib/useWatchlist';

interface MovieCardProps {
  movie: Movie;
  priority?: boolean;
}

const MovieCard = ({ movie, priority = false }: MovieCardProps) => {
  const { has, toggle } = useWatchlist();
  if (!movie || movie.id == null) return null;

  const id = movie.id;
  const upcoming = movie.status === 'UPCOMING';
  const days = daysUntil(movie.releaseDate);
  const genres = genreList(movie.genres).slice(0, 2);
  const saved = has(id);

  const onSave = () => {
    const added = toggle(id);
    toast.success(added ? `${movie.title} added to your watchlist` : `${movie.title} removed from your watchlist`);
  };

  return (
    <article className="group relative">
      <Link href={`/show/${id}`} className="block rounded-lg" aria-label={`${movie.title}: ${upcoming ? 'details' : 'showtimes and tickets'}`}>
        <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-line bg-panel">
          <Image
            src={movie.posterUrl}
            alt=""
            fill
            preload={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover object-top transition duration-500 group-hover:scale-[1.035]"
          />
          <span className="absolute left-2.5 top-2.5 rounded bg-black/75 px-2 py-1 text-xs font-semibold text-white">
            {movie.ageRating}
          </span>
          {upcoming && (
            <span className="absolute bottom-3 left-2.5 inline-flex items-center gap-1.5 rounded bg-black/75 px-2.5 py-1 text-xs font-medium text-white">
              <CalendarDays size={14} />
              {days === 0 ? 'Out today' : days === 1 ? 'Tomorrow' : `In ${days} days`}
            </span>
          )}
        </div>
        <div className="mt-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-ink">{movie.title}</h3>
            <p className="mt-0.5 truncate text-sm text-muted">
              {upcoming ? `Opens ${formatReleaseDate(movie.releaseDate)}` : [formatRuntime(movie.duration), ...genres].filter(Boolean).join(' · ')}
            </p>
          </div>
          <ArrowUpRight size={17} className="mt-1 shrink-0 text-muted transition-colors group-hover:text-primary" />
        </div>
      </Link>
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
        className={`absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-md transition-colors ${saved ? 'bg-primary text-black' : 'bg-black/75 text-white hover:bg-black'}`}
      >
        <Heart size={17} className={saved ? 'fill-current' : ''} />
      </button>
    </article>
  );
};

export default MovieCard;
