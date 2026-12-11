'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ChevronLeft, ChevronRight, Ticket } from 'lucide-react';
import { type Movie } from '@/types/movie';
import { formatRuntime, genreList } from '@/lib/movieFormat';

export default function Hero({ activeShows }: { activeShows: Movie[] }) {
  const [index, setIndex] = useState(0);
  const count = activeShows.length;
  const movie = activeShows[index % count];
  const move = (direction: number) => setIndex((current) => (current + direction + count) % count);

  return (
    <section className="cinema-hero relative isolate overflow-hidden" aria-label="Featured movies">
      {movie?.backdropUrl && (
        <Image key={movie.id} src={movie.backdropUrl.replace('/t/p/original/', '/t/p/w1280/')} alt="" fill preload={index === 0} sizes="100vw" className="hero-art object-cover" />
      )}
      <div className="hero-shade absolute inset-0" />
      <div className="cinema-wrap relative flex min-h-[535px] flex-col justify-end py-12 sm:min-h-[555px] lg:min-h-[600px] lg:py-14">
        <div key={movie?.id} className="cinema-enter max-w-[590px]">
          <p className="cinema-kicker mb-5 flex items-center gap-2.5"><span className="size-2 rounded-full bg-primary" />{movie ? 'Featured film' : 'BookYourSeat'}</p>
          <h1 className="display-type text-[clamp(3.65rem,8.2vw,7.9rem)] leading-[.88] text-ink">
            {movie?.title ?? 'Find your next film'}
          </h1>
          {movie && (
            <>
              <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-medium text-ink/85">
                <span className="rounded border border-white/30 px-1.5 py-0.5 text-xs">{movie.ageRating}</span>
                {[formatRuntime(movie.duration), ...genreList(movie.genres).slice(0, 2)].join('  /  ')}
              </p>
              <p className="mt-4 max-w-[465px] text-sm leading-relaxed text-ink/75 sm:text-base">{movie.description}</p>
            </>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            {movie && <Link href={`/show/${movie.id}`} className="cinema-button cinema-button-primary"><Ticket size={18} /> Book tickets</Link>}
            <Link href="#movies" className="cinema-button cinema-button-outline">Browse movies <ArrowDown size={16} /></Link>
          </div>
        </div>
        {count > 1 && (
          <div className="mt-8 flex w-fit items-center gap-3 self-end rounded-lg border border-white/20 bg-black/45 p-1.5 text-ink backdrop-blur-sm sm:absolute sm:bottom-12 sm:right-6 lg:right-10">
            <button type="button" className="cinema-icon" aria-label="Previous featured film" onClick={() => move(-1)}><ChevronLeft size={19} /></button>
            <span aria-live="polite" className="min-w-10 text-center text-xs tabular-nums">{index % count + 1} / {count}</span>
            <button type="button" className="cinema-icon" aria-label="Next featured film" onClick={() => move(1)}><ChevronRight size={19} /></button>
          </div>
        )}
      </div>
    </section>
  );
}
