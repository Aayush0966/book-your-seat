import { PrismaClient, Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

// Demo seed: screens, a handful of real movies with TMDB artwork, a week of
// shows on every screen, the README test account and a demo coupon.
// Safe to re-run: everything is upserted or replaced.
const prisma = new PrismaClient();

const IMG = 'https://image.tmdb.org/t/p';
const DAY = 24 * 60 * 60;
const SHOW_WINDOW_DAYS = 7;
const DAILY_SHOWS: Array<[number, number]> = [
  [10, 30],
  [14, 0],
  [17, 30],
  [21, 0],
];

const SCREENS = [
  { screenNumber: 1, type: 'STANDARD' as const, totalSeats: 100 },
  { screenNumber: 2, type: 'THREED' as const, totalSeats: 80 },
  { screenNumber: 3, type: 'IMAX' as const, totalSeats: 120 },
];

// Same shape the TMDB sync writes (see buildPricing in src/services/tmdbService.ts).
const pricingFor = (screens: { id: number; type: string }[]) =>
  screens.map((screen) => {
    const imax = screen.type === 'IMAX';
    const threeD = screen.type === 'THREED';
    return {
      screenId: screen.id,
      type: screen.type,
      prices: {
        platinum: imax ? 600 : threeD ? 400 : 300,
        gold: imax ? 400 : threeD ? 300 : 200,
        silver: imax ? 300 : threeD ? 250 : 150,
      },
    };
  });

type SeedMovie = {
  title: string;
  description: string;
  director: string;
  casts: string[];
  genres: string[];
  duration: number;
  ageRating: string;
  language: string;
  poster: string;
  backdrop: string;
  status: 'ACTIVE' | 'UPCOMING';
  releaseInDays?: number;
};

const MOVIES: SeedMovie[] = [
  {
    title: 'Dune: Part Two',
    description:
      'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family, facing a choice between the love of his life and the fate of the universe.',
    director: 'Denis Villeneuve',
    casts: ['Timothée Chalamet', 'Zendaya', 'Rebecca Ferguson', 'Austin Butler', 'Javier Bardem'],
    genres: ['Science Fiction', 'Adventure'],
    duration: 166,
    ageRating: 'PG-13',
    language: 'English',
    poster: '1pdfLvkbY9ohJlCjQH2CZjjYVvJ',
    backdrop: 'xOMo8BRK7PfcJv9JCnx7s5hj0PX',
    status: 'ACTIVE',
  },
  {
    title: 'Oppenheimer',
    description:
      'The story of J. Robert Oppenheimer and the Manhattan Project, and the scientist who changed the world forever by building the atomic bomb.',
    director: 'Christopher Nolan',
    casts: ['Cillian Murphy', 'Emily Blunt', 'Matt Damon', 'Robert Downey Jr.', 'Florence Pugh'],
    genres: ['Drama', 'History'],
    duration: 180,
    ageRating: 'R',
    language: 'English',
    poster: '8Gxv8gSFCU0XGDykEGv7zR1n2ua',
    backdrop: 'rLb2cwF3Pazuxaj0sRXQ037tGI1',
    status: 'ACTIVE',
  },
  {
    title: 'Interstellar',
    description:
      'With Earth running out of food, a team of explorers travels through a wormhole in search of a new home for humanity.',
    director: 'Christopher Nolan',
    casts: ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain', 'Michael Caine'],
    genres: ['Science Fiction', 'Drama', 'Adventure'],
    duration: 169,
    ageRating: 'PG-13',
    language: 'English',
    poster: 'gEU2QniE6E77NI6lCU6MxlNBvIx',
    backdrop: 'rAiYTfKGqDCRIIqo664sY9XZIvQ',
    status: 'ACTIVE',
  },
  {
    title: 'The Dark Knight',
    description:
      'Batman raises the stakes in his war on crime, and finds himself tested by a criminal mastermind known as the Joker.',
    director: 'Christopher Nolan',
    casts: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart', 'Gary Oldman'],
    genres: ['Action', 'Crime', 'Drama'],
    duration: 152,
    ageRating: 'PG-13',
    language: 'English',
    poster: 'qJ2tW6WMUDux911r6m7haRef0WH',
    backdrop: 'nMKdUUepR0i5zn0y1T4CsSB5chy',
    status: 'ACTIVE',
  },
  {
    title: 'Inception',
    description:
      'A thief who steals corporate secrets through dream-sharing technology is given the inverse task: planting an idea in the mind of a CEO.',
    director: 'Christopher Nolan',
    casts: ['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Elliot Page', 'Tom Hardy'],
    genres: ['Action', 'Science Fiction', 'Thriller'],
    duration: 148,
    ageRating: 'PG-13',
    language: 'English',
    poster: 'oYuLEt3zVCKq57qu2F8dT7NIa6f',
    backdrop: '8ZTVqvKDQ8emSGUEMjsS4yHAwrp',
    status: 'ACTIVE',
  },
  {
    title: 'Dune',
    description:
      'Paul Atreides, a brilliant young man born into a great destiny, must travel to the most dangerous planet in the universe to secure the future of his people.',
    director: 'Denis Villeneuve',
    casts: ['Timothée Chalamet', 'Rebecca Ferguson', 'Oscar Isaac', 'Zendaya'],
    genres: ['Science Fiction', 'Adventure'],
    duration: 155,
    ageRating: 'PG-13',
    language: 'English',
    poster: 'd5NXSklXo0qyIYkgV94XAgMIckC',
    backdrop: 'jYEW5xZkZk2WTrdbMGAPFuBqbDc',
    status: 'UPCOMING',
    releaseInDays: 9,
  },
  {
    title: 'The Shawshank Redemption',
    description:
      'Imprisoned for a crime he did not commit, Andy Dufresne finds hope and friendship over two decades behind the walls of Shawshank prison.',
    director: 'Frank Darabont',
    casts: ['Tim Robbins', 'Morgan Freeman', 'Bob Gunton'],
    genres: ['Drama', 'Crime'],
    duration: 142,
    ageRating: 'R',
    language: 'English',
    poster: '9cqNxx0GxF0bflZmeSMuL5tnGzr',
    backdrop: 'kXfqcdQKsToO0OUXHcrrNCHDBzO',
    status: 'UPCOMING',
    releaseInDays: 16,
  },
  {
    title: 'Elemental',
    description:
      'In a city where fire, water, land and air residents live together, a fiery young woman and a go-with-the-flow guy discover something elemental: how much they have in common.',
    director: 'Peter Sohn',
    casts: ['Leah Lewis', 'Mamoudou Athie', 'Ronnie del Carmen'],
    genres: ['Animation', 'Family', 'Fantasy'],
    duration: 101,
    ageRating: 'PG',
    language: 'English',
    poster: '8riWcADI1ekEiBguVB9vkilhiQm',
    backdrop: '8riWcADI1ekEiBguVB9vkilhiQm',
    status: 'UPCOMING',
    releaseInDays: 23,
  },
];

async function main() {
  console.log('🌱 Seeding demo data...');

  const screens = await Promise.all(
    SCREENS.map((s) =>
      prisma.screen.upsert({
        where: { screenNumber: s.screenNumber },
        update: { type: s.type, totalSeats: s.totalSeats },
        create: s,
      }),
    ),
  );
  console.log('✅ Screens:', screens.map((s) => `${s.screenNumber} (${s.type})`).join(', '));

  const pricing = pricingFor(screens) as unknown as Prisma.InputJsonValue;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const todaySec = Math.floor(today.getTime() / 1000);

  for (const m of MOVIES) {
    const startSec = todaySec + (m.releaseInDays ?? 0) * DAY;
    const data = {
      title: m.title,
      description: m.description,
      director: m.director,
      casts: m.casts,
      genres: m.genres,
      duration: m.duration,
      ageRating: m.ageRating,
      language: m.language,
      posterUrl: `${IMG}/w500/${m.poster}.jpg`,
      backdropUrl: `${IMG}/original/${m.backdrop}.jpg`,
      status: m.status,
      releaseDate: startSec,
    };
    const existing = await prisma.movie.findFirst({ where: { title: m.title } });
    const movie = existing
      ? await prisma.movie.update({ where: { id: existing.id }, data })
      : await prisma.movie.create({ data });

    const shows = screens.flatMap((screen) =>
      DAILY_SHOWS.map(([h, min]) => {
        const t = new Date(startSec * 1000);
        t.setUTCHours(h, min, 0, 0);
        return {
          movieId: movie.id,
          screenId: screen.id,
          showTime: Math.floor(t.getTime() / 1000),
          startDate: startSec,
          endDate: startSec + SHOW_WINDOW_DAYS * DAY,
          pricing,
        };
      }),
    );
    await prisma.$transaction(async (tx) => {
      await tx.show.deleteMany({ where: { movieId: movie.id, endDate: { lt: todaySec }, bookings: { none: {} } } });
      const existing = await tx.show.findMany({ where: { movieId: movie.id, endDate: { gte: todaySec } } });
      for (const show of shows) {
        const scheduled = existing.find((item) =>
          item.screenId === show.screenId && item.showTime % DAY === show.showTime % DAY &&
          item.startDate <= show.endDate && item.endDate >= show.startDate,
        );
        if (scheduled) {
          await tx.show.update({ where: { id: scheduled.id }, data: { endDate: Math.max(scheduled.endDate, show.endDate), pricing } });
        } else {
          await tx.show.create({ data: show });
        }
      }
    });
    console.log(`🎬 ${m.title} (${m.status}) with ${shows.length} daily showtimes`);
  }

  // The test account from the README.
  const password = await bcrypt.hash('test123', 10);
  await prisma.user.upsert({
    where: { email: 'test@gmail.com' },
    update: {},
    create: { fullName: 'Demo Visitor', email: 'test@gmail.com', password, role: 'USER' },
  });
  console.log('👤 Test user: test@gmail.com / test123');

  await prisma.coupon.upsert({
    where: { code: 'WELCOME10' },
    update: { isActive: true, expiryDate: todaySec + 365 * DAY },
    create: { code: 'WELCOME10', discount: 10, expiryDate: todaySec + 365 * DAY, usageCount: 0, isActive: true },
  });
  console.log('🎟️  Coupon: WELCOME10 (10% off)');

  console.log('🎉 Demo data ready.');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
