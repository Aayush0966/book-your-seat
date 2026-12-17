// Read-time clean-up of the movie catalogue. The database can hold rows the
// site should never show as-is (duplicate syncs, admin test entries, films
// whose status was never moved on), so every listing goes through here.
// `prisma/cleanup-catalog.ts` fixes the same problems in the data itself.
import { cinemaClock, DAY_SEC } from './cinemaTime';

/** Showtimes open between these hours (Nepal time); anything else is bad data. */
export const FIRST_SHOW_HOUR = 9;
export const LAST_SHOW_HOUR = 22;

export const isSensibleShowtime = (showTime: number) => {
  const { hour } = cinemaClock(showTime);
  return hour >= FIRST_SHOW_HOUR && hour <= LAST_SHOW_HOUR;
};

/** "Avengers: Doomsday" and "avengers doomsday " are the same film. */
export const titleKey = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '');

const GENRE_ALIASES: Record<string, string> = {
  'sci-fi': 'Science Fiction',
  'sci fi': 'Science Fiction',
  scifi: 'Science Fiction',
  'science-fiction': 'Science Fiction',
  'science fiction': 'Science Fiction',
  'sci-fi & fantasy': 'Science Fiction',
  'action & adventure': 'Action',
  romcom: 'Romance',
};

/** One spelling per genre, so the filter chips don't split ("Sci-Fi" vs "Science Fiction"). */
export const normaliseGenre = (genre: string) => {
  const g = genre.trim();
  return GENRE_ALIASES[g.toLowerCase()] ?? g;
};

export const normaliseGenres = (genres: unknown): string[] =>
  Array.isArray(genres) ? [...new Set(genres.map((g) => normaliseGenre(String(g))).filter(Boolean))] : [];

// Lorem ipsum vocabulary (the classic passage and the de Finibus text it comes from).
const LOREM = new Set(
  `lorem ipsum dolor sit amet consectetur consectetuer adipiscing adipisci adipisicing elit sed do eiusmod tempor incididunt ut labore
  et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis
  aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident
  sunt culpa qui officia deserunt mollit anim id est laborum perspiciatis unde omnis iste natus error voluptatem accusantium
  doloremque laudantium totam rem aperiam eaque ipsa quae ab illo inventore veritatis quasi architecto beatae vitae dicta explicabo
  nemo ipsam quia voluptas aspernatur aut odit fugit consequuntur magni dolores eos ratione sequi nesciunt neque porro quisquam
  dolorem numquam eius modi tempora incidunt magnam quaerat etiam autem vel eum iure quam nihil molestiae illum quo minus
  maxime placeat facere possimus assumenda repellendus temporibus quibusdam officiis debitis rerum necessitatibus saepe eveniet
  voluptates repudiandae recusandae itaque earum hic tenetur sapiente delectus reiciendis voluptatibus maiores alias perferendis
  doloribus asperiores repellat at vero accusamus iusto odio dignissimos ducimus blanditiis praesentium deleniti atque corrupti quos
  quas molestias excepturi obcaecati cupiditate provident similique mollitia animi distinctio libero tempore cum soluta nobis eligendi
  optio cumque impedit facilis expedita harum`.split(/\s+/),
);

const isLoremWord = (w: string) => LOREM.has(w) || (w.length >= 4 && [...LOREM].some((l) => l.length > w.length && l.startsWith(w)));

/** True for filler like "Accusantium laborum" or "Ut consequat Adipis". */
export const isPlaceholderText = (text: unknown) => {
  const words = String(text ?? '').toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.length < 2) return false;
  return words.filter(isLoremWord).length / words.length >= 0.75;
};

interface CatalogShow {
  startDate: number;
  endDate: number;
  showTime: number;
}

interface CatalogMovie {
  id?: number;
  title: string;
  director: string;
  description: string;
  casts: unknown;
  genres: unknown;
  status: string;
  releaseDate: number;
  shows: CatalogShow[];
}

/**
 * The status to show a film under, from its dates rather than whatever was
 * last saved: a film can't be "now showing" before it is released, and one
 * that has been released and has shows running isn't "coming soon".
 */
export const effectiveStatus = (movie: Pick<CatalogMovie, 'status' | 'releaseDate' | 'shows'>, now: number) => {
  if (movie.status === 'COMPLETED') return 'COMPLETED' as const;
  const released = movie.releaseDate <= now + DAY_SEC; // a day of slack for timezones
  if (!released) return 'UPCOMING' as const;
  const running = movie.shows.some((s) => s.startDate <= now + DAY_SEC && s.endDate > now);
  if (movie.status === 'UPCOMING' && running) return 'ACTIVE' as const;
  return movie.status as 'ACTIVE' | 'UPCOMING';
};

/** Strip placeholder credits, tidy genres, drop impossible showtimes and settle the status. */
export function sanitiseMovie<M extends CatalogMovie>(movie: M, now: number): M {
  const casts = Array.isArray(movie.casts) ? movie.casts.map(String).filter((c) => c.trim() && c !== 'Unknown' && !isPlaceholderText(c)) : [];
  const shows = movie.shows.filter((s) => isSensibleShowtime(s.showTime));
  const status = effectiveStatus({ ...movie, shows }, now);
  // When a coming-soon film actually opens: its release day, or its first show if later.
  const firstShow = shows.length ? Math.min(...shows.map((s) => s.startDate)) : movie.releaseDate;
  return {
    ...movie,
    opensAt: Math.max(movie.releaseDate, firstShow),
    title: movie.title.trim(),
    director: isPlaceholderText(movie.director) || movie.director === 'Unknown' ? '' : movie.director.trim(),
    description: isPlaceholderText(movie.description) ? '' : movie.description,
    casts,
    genres: normaliseGenres(movie.genres),
    shows,
    status,
  };
}

/** One card per film: keep the copy with the most shows (then the oldest). */
export function dedupeMovies<M extends CatalogMovie>(movies: M[]): M[] {
  const byTitle = new Map<string, M>();
  for (const m of movies) {
    const key = titleKey(m.title);
    const kept = byTitle.get(key);
    const better = !kept || m.shows.length > kept.shows.length || (m.shows.length === kept.shows.length && (m.id ?? 0) < (kept.id ?? 0));
    if (better) byTitle.set(key, m);
  }
  const keep = new Set(byTitle.values());
  return movies.filter((m) => keep.has(m));
}
