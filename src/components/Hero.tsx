'use client'
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Clock, Ticket, Film } from "lucide-react";
import { Movie } from "@/types/movie";
import { formatRuntime, genreList } from "@/lib/movieFormat";

interface HeroProps {
  activeShows: Movie[];
}

const ROTATE_MS = 6000;

const Hero = ({ activeShows }: HeroProps) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const count = activeShows?.length ?? 0;

  useEffect(() => {
    if (count < 2 || paused) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
    return () => clearTimeout(t);
  }, [index, count, paused]);

  if (!count) {
    return (
      <div className="relative flex h-[60svh] w-full items-center justify-center bg-[#0c0708] pt-16">
        <p className="text-white/70">New movies are on their way. Check back soon.</p>
      </div>
    );
  }

  const movie = activeShows[index % count];
  const genres = genreList(movie.genres).slice(0, 3);

  return (
    <section
      className="relative isolate w-full overflow-hidden bg-[#0c0708]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Now showing"
    >
      <div className="relative h-[78svh] min-h-[520px] md:h-[88vh] md:max-h-[860px]">
        {/* Backdrop: crossfades between films with a slow push-in. */}
        <AnimatePresence initial={false}>
          <motion.div
            key={movie.id}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
          >
            <motion.div
              className="absolute inset-0"
              initial={{ scale: reduceMotion ? 1 : 1.08 }}
              animate={{ scale: 1 }}
              transition={{ duration: reduceMotion ? 0 : ROTATE_MS / 1000 + 1.5, ease: "easeOut" }}
            >
              <Image src={movie.backdropUrl} alt="" fill priority sizes="100vw" className="object-cover object-[center_20%]" />
            </motion.div>
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c0708] via-[#0c0708]/75 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0708] via-[#0c0708]/30 to-[#0c0708]/40" />

        {/* Copy */}
        <div className="absolute inset-0 flex items-end pb-28 md:items-center md:pb-0">
          <div className="container mx-auto px-4 md:px-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={movie.id}
                className="max-w-2xl text-white"
                // Quick swap: the old copy shouldn't linger at half opacity.
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/90 backdrop-blur">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                  Now showing
                </span>
                <h1 className="mt-4 text-4xl font-black leading-[1.02] tracking-tight sm:text-5xl md:text-7xl">
                  {movie.title}
                </h1>
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-white/80">
                  <span className="rounded border border-white/30 px-1.5 py-0.5 text-xs font-bold">{movie.ageRating}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />{formatRuntime(movie.duration)}</span>
                  {genres.length > 0 && <span>{genres.join(" · ")}</span>}
                  <span className="hidden sm:inline">{movie.language}</span>
                </div>
                <p className="mt-4 line-clamp-2 max-w-xl text-base text-white/75 md:line-clamp-3 md:text-lg">
                  {movie.description}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    href={`/show/${movie.id}`}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 hover:bg-dark-primary"
                  >
                    <Ticket className="h-5 w-5" />
                    Book tickets
                  </Link>
                  <a
                    href="#movies"
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-6 py-3 font-semibold text-white backdrop-blur transition hover:bg-white/15"
                  >
                    <Film className="h-5 w-5" />
                    All films
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Poster rail: jump to any film; the active one shows a progress bar. */}
        {count > 1 && (
          <div className="absolute inset-x-0 bottom-5 md:bottom-10">
            <div className="container mx-auto flex justify-start px-4 md:justify-end md:px-8">
              <div className="no-scrollbar flex max-w-full gap-2.5 overflow-x-auto pb-1 md:gap-3">
                {activeShows.map((m, i) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Show ${m.title}`}
                    aria-current={i === index}
                    className={`relative h-[72px] w-12 shrink-0 overflow-hidden rounded-md ring-2 transition md:h-24 md:w-16 ${
                      i === index ? "ring-white" : "opacity-60 ring-transparent hover:opacity-100"
                    }`}
                  >
                    <Image src={m.posterUrl} alt="" fill sizes="64px" className="object-cover" />
                    {i === index && !paused && !reduceMotion && (
                      <motion.span
                        key={`bar-${index}`}
                        className="absolute bottom-0 left-0 h-1 bg-primary"
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: ROTATE_MS / 1000, ease: "linear" }}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Hero;
