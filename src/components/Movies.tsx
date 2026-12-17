"use client"
import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, X, Heart, Film } from 'lucide-react';
import MovieCard from './MovieCard';
import { Movie } from '@/types/movie';
import { genreList, nameList } from '@/lib/movieFormat';
import { useWatchlist } from '@/lib/useWatchlist';

interface MoviesProps {
  activeShows: Movie[];
  upcomingShows: Movie[];
}

type Tab = 'now' | 'soon';

const Movies: React.FC<MoviesProps> = ({ activeShows, upcomingShows }) => {
  const [tab, setTab] = useState<Tab>('now');
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState<string>('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const { ids: saved } = useWatchlist();

  const source = tab === 'now' ? activeShows : upcomingShows;
  const genres = useMemo(() => {
    const all = new Set<string>();
    source.forEach((m) => genreList(m.genres).forEach((g) => all.add(g)));
    return ['All', ...Array.from(all).sort()];
  }, [source]);

  const q = query.trim().toLowerCase();
  const shown = source.filter((m) => {
    if (genre !== 'All' && !genreList(m.genres).includes(genre)) return false;
    if (savedOnly && (m.id == null || !saved.includes(m.id))) return false;
    if (!q) return true;
    return [m.title, m.director, ...nameList(m.casts)].some((v) => String(v).toLowerCase().includes(q));
  });
  const filtering = q || genre !== 'All' || savedOnly;

  const switchTab = (t: Tab) => {
    setTab(t);
    setGenre('All');
  };
  // "All" and "Watchlist" are alternatives: picking one clears the other.
  const pickGenre = (g: string) => {
    setGenre(g);
    if (g === 'All') setSavedOnly(false);
  };
  const clear = () => {
    setQuery('');
    setGenre('All');
    setSavedOnly(false);
  };

  return (
    <div id="movies" className="container mx-auto scroll-mt-24 px-4 md:px-8">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-white md:text-4xl">What&apos;s on</h2>
          <p className="mt-1 text-white/60">Pick a film, choose a seat, and you&apos;re in.</p>
        </div>
        <div role="tablist" aria-label="Movies" className="inline-flex self-start rounded-full bg-white/5 p-1 ring-1 ring-white/10">
          {([['now', 'Now showing', activeShows.length], ['soon', 'Coming soon', upcomingShows.length]] as const).map(([key, label, n]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => switchTab(key)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition md:px-5 ${
                tab === key ? 'bg-white text-black' : 'text-white/70 hover:text-white'
              }`}
            >
              {label} <span className={tab === key ? 'text-black/50' : 'text-white/40'}>{n}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Search and filters */}
      <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block lg:w-80">
          <span className="sr-only">Search movies, actors or directors</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, actors, directors"
            className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pl-10 pr-10 text-base text-white placeholder:text-white/40 focus:border-primary/70 focus:outline-none focus:ring-2 focus:ring-primary/30 md:text-sm"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          {genres.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={g === 'All' ? genre === 'All' && !savedOnly : genre === g}
              onClick={() => pickGenre(g)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm transition ${
                (g === 'All' ? genre === 'All' && !savedOnly : genre === g)
                  ? 'bg-primary text-white'
                  : 'bg-white/5 text-white/70 ring-1 ring-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              {g}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition ${
              savedOnly ? 'bg-white text-black' : 'bg-white/5 text-white/70 ring-1 ring-white/10 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current text-primary' : ''}`} />
            Watchlist{saved.length ? ` (${saved.length})` : ''}
          </button>
        </div>
      </div>

      {/* Re-animates only when the tab changes. Filtering updates in place: an
          exit animation keyed on the filters could leave the old "no matches"
          panel on screen after "Clear filters". */}
      <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="mt-8">
        <p className="sr-only" aria-live="polite">{`${shown.length} ${shown.length === 1 ? 'film' : 'films'} shown`}</p>
          {shown.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:gap-x-6 lg:grid-cols-4 xl:grid-cols-5">
              {shown.map((m, i) => (
                <MovieCard key={m.id} movie={m} priority={i < 4} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
              <Film className="h-10 w-10 text-white/30" />
              <p className="mt-4 font-semibold text-white">
                {filtering ? 'No movies match those filters' : tab === 'now' ? 'Nothing is showing right now' : 'No upcoming releases yet'}
              </p>
              <p className="mt-1 text-sm text-white/55">
                {savedOnly && !saved.length ? 'Tap the heart on any poster to save it here.' : filtering ? 'Try another genre or search.' : 'Check back soon.'}
              </p>
              {filtering && (
                <button type="button" onClick={clear} className="mt-5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black">
                  Clear filters
                </button>
              )}
            </div>
          )}
      </motion.div>
    </div>
  );
};

export default Movies;
