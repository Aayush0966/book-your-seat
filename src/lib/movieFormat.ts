// Small display helpers shared by the movie cards, hero and filters.

/** 166 -> "2h 46m" */
export const formatRuntime = (minutes: number) => {
  if (!minutes || minutes <= 0) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
};

/** Genres are stored as JSON; normalise them to a list of strings. */
export const genreList = (genres: unknown): string[] =>
  Array.isArray(genres) ? genres.map((g) => String(g)).filter(Boolean) : [];

/** Whole days from today until a release date stored in Unix seconds (0 = today or past). */
export const daysUntil = (releaseDateSec: number) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const diff = releaseDateSec * 1000 - start.getTime();
  return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
};

/** "Fri, 6 Dec" for a release date in Unix seconds. */
export const formatReleaseDate = (releaseDateSec: number) =>
  new Date(releaseDateSec * 1000).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
