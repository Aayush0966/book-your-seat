'use client'
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Heart, Ticket, CalendarDays } from 'lucide-react';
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
  const opens = movie.opensAt ?? movie.releaseDate;
  const days = daysUntil(opens);
  const genres = genreList(movie.genres).slice(0, 2);
  const saved = has(id);

  const onSave = () => {
    const added = toggle(id);
    toast.success(added ? `${movie.title} added to your watchlist` : `${movie.title} removed from your watchlist`);
  };

  return (
    <motion.article whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="group relative">
      <Link href={`/show/${id}`} className="block focus:outline-none" aria-label={`${movie.title}: ${upcoming ? 'details' : 'showtimes and tickets'}`}>
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/10 transition duration-300 group-hover:ring-primary/60 group-hover:shadow-[0_18px_50px_-12px_rgba(231,76,60,0.45)] group-focus-visible:ring-2 group-focus-visible:ring-primary">
          <Image
            src={movie.posterUrl}
            alt={`${movie.title} poster`}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-70 transition group-hover:opacity-100" />

          <span className="absolute left-2.5 top-2.5 rounded bg-black/60 px-1.5 py-0.5 text-[11px] font-bold text-white backdrop-blur">
            {movie.ageRating}
          </span>

          {upcoming && (
            <span className="absolute bottom-3 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-black">
              <CalendarDays className="h-3.5 w-3.5" />
              {days <= 0 ? 'Opening soon' : days === 1 ? 'Tomorrow' : `In ${days} days`}
            </span>
          )}
          {!upcoming && (
            <span className="absolute inset-x-2.5 bottom-3 hidden translate-y-2 items-center justify-center gap-2 rounded-full bg-primary py-2 text-sm font-semibold text-white opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:flex">
              <Ticket className="h-4 w-4" />
              Book tickets
            </span>
          )}
        </div>
        <div className="mt-3 px-0.5">
          <h3 className="line-clamp-1 font-semibold text-white">{movie.title}</h3>
          <p className="mt-0.5 line-clamp-1 text-sm text-white/55">
            {upcoming ? `Opens ${formatReleaseDate(opens)}` : [formatRuntime(movie.duration), ...genres].filter(Boolean).join(' · ')}
          </p>
        </div>
      </Link>
      {/* A sibling of the link, not inside it: a button can't be nested in a link. */}
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
        className={`absolute right-2.5 top-2.5 z-10 grid h-9 w-9 place-items-center rounded-full backdrop-blur transition ${
          saved ? 'bg-primary text-white' : 'bg-black/50 text-white/90 hover:bg-black/70'
        }`}
      >
        <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
      </button>
    </motion.article>
  );
};

export default MovieCard;
