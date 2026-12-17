// Small display helpers shared by the movie cards, hero and filters.
import { normaliseGenres } from './catalog';
import { cinemaDayStart, DAY_SEC, formatCinemaDate, nowSec } from './cinemaTime';

/** 166 -> "2h 46m" */
export const formatRuntime = (minutes: number) => {
  if (!minutes || minutes <= 0) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
};

/** Genres are stored as JSON; normalise them to a list of strings, one spelling per genre. */
export const genreList = (genres: unknown): string[] => normaliseGenres(genres);

/** Names stored as a JSON list (cast). */
export const nameList = (names: unknown): string[] => (Array.isArray(names) ? names.map(String).filter(Boolean) : []);

/** Whole cinema days from today until a date in Unix seconds (0 = today, negative = past). */
export const daysUntil = (sec: number) => Math.round((cinemaDayStart(sec) - cinemaDayStart(nowSec())) / DAY_SEC);

/** "Fri 6 Dec" (plus the year when it isn't this year) for a date in Unix seconds. */
export const formatReleaseDate = (sec: number) => formatCinemaDate(sec);
