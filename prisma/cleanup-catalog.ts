import { PrismaClient, Prisma } from '@prisma/client';
import { effectiveStatus, isPlaceholderText, isSensibleShowtime, normaliseGenres, titleKey } from '../src/lib/catalog';
import { cinemaAt, cinemaDayStart } from '../src/lib/cinemaTime';

// One-off repair of catalogue data the site used to show as-is:
//   - duplicate movies (concurrent TMDB syncs) are merged into one row
//   - statuses are set from release dates (no "now showing" 2027 films,
//     no "coming soon" films that have already opened)
//   - lorem-ipsum directors and cast are cleared
//   - genres get one spelling ("Sci-Fi" -> "Science Fiction")
//   - showtimes created in UTC (3:15 AM, 11:45 PM in Nepal) move to the
//     intended Nepal time, if nobody has booked them yet
//
// Dry run by default. Run with --apply to write:
//   npx tsx prisma/cleanup-catalog.ts           # report only
//   npx tsx prisma/cleanup-catalog.ts --apply   # fix the data
const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');
const now = Math.floor(Date.now() / 1000);

const log = (msg: string) => console.log(`${APPLY ? '✔' : '•'} ${msg}`);

async function mergeDuplicates() {
  const movies = await prisma.movie.findMany({ include: { shows: { select: { id: true } } }, orderBy: { id: 'asc' } });
  const groups = new Map<string, typeof movies>();
  for (const m of movies) groups.set(titleKey(m.title), [...(groups.get(titleKey(m.title)) ?? []), m]);

  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const [keep, ...dupes] = [...group].sort((a, b) => b.shows.length - a.shows.length || a.id - b.id);
    for (const dupe of dupes) {
      log(`Merge duplicate "${dupe.title}" #${dupe.id} into #${keep.id}`);
      if (!APPLY) continue;
      await prisma.$transaction([
        prisma.show.updateMany({ where: { movieId: dupe.id }, data: { movieId: keep.id } }),
        prisma.movie.delete({ where: { id: dupe.id } }),
      ]);
    }
  }
}

async function removeDuplicateShows() {
  const shows = await prisma.show.findMany({ include: { _count: { select: { bookings: true } } }, orderBy: { id: 'asc' } });
  const seen = new Set<string>();
  for (const show of shows) {
    const key = `${show.movieId}:${show.screenId}:${show.showTime % (24 * 3600)}`;
    if (!seen.has(key)) {
      seen.add(key);
      continue;
    }
    if (show._count.bookings > 0) continue;
    log(`Delete duplicate show #${show.id} (movie #${show.movieId}, screen #${show.screenId})`);
    if (APPLY) await prisma.show.delete({ where: { id: show.id } });
  }
}

async function fixShowtimes() {
  const shows = await prisma.show.findMany({ include: { _count: { select: { bookings: true } } } });
  for (const show of shows) {
    if (isSensibleShowtime(show.showTime) || show._count.bookings > 0) continue;
    // These were meant as Nepal clock times but were saved as UTC ones.
    const utc = new Date(show.showTime * 1000);
    const fixed = cinemaAt(cinemaDayStart(show.startDate), utc.getUTCHours(), utc.getUTCMinutes());
    if (!isSensibleShowtime(fixed)) continue;
    log(`Move show #${show.id} to ${new Date(fixed * 1000).toISOString()} (${utc.getUTCHours()}:${String(utc.getUTCMinutes()).padStart(2, '0')} Nepal time)`);
    if (APPLY) await prisma.show.update({ where: { id: show.id }, data: { showTime: fixed } });
  }
}

async function tidyMovies() {
  const movies = await prisma.movie.findMany({ include: { shows: { select: { startDate: true, endDate: true, showTime: true } } } });
  for (const m of movies) {
    const data: Prisma.MovieUpdateInput = {};
    const status = effectiveStatus(m, now);
    if (status !== m.status) data.status = status;
    if (isPlaceholderText(m.director)) data.director = '';
    const casts = Array.isArray(m.casts) ? m.casts.map(String) : [];
    const realCast = casts.filter((c) => !isPlaceholderText(c));
    if (realCast.length !== casts.length) data.casts = realCast;
    const genres = normaliseGenres(m.genres);
    if (JSON.stringify(genres) !== JSON.stringify(m.genres)) data.genres = genres;
    if (!Object.keys(data).length) continue;
    log(`Update "${m.title}" #${m.id}: ${Object.keys(data).join(', ')}${data.status ? ` (${m.status} -> ${data.status})` : ''}`);
    if (APPLY) await prisma.movie.update({ where: { id: m.id }, data });
  }
}

async function main() {
  console.log(APPLY ? 'Fixing catalogue data…' : 'Dry run: nothing will be written. Re-run with --apply to fix.');
  await mergeDuplicates();
  await removeDuplicateShows();
  await fixShowtimes();
  await tidyMovies();
  console.log('Done.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
