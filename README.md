<div align="center">
  <img src="public/logo.png" alt="Book Your Seat" width="72" />

# Book Your Seat

Movie ticket booking with live seat selection, eSewa and Khalti payments, digital tickets and an admin dashboard.

**[Open the live demo →](https://bookyourseat.lowkeybuilds.dev)**

</div>

## Try the demo

The live site is a demo. Payments run in the gateways' test mode, so no real money moves.

| What | How |
| --- | --- |
| User account | Press **Try the demo account** when you pick a showtime, or sign in with `test@gmail.com` / `test123` |
| Admin dashboard | Go to `/admin`, enter `admin@bookyourseat.com` and the code `101010` |
| Coupon | `WELCOME10` takes 10% off at checkout |
| eSewa (test) | ID `9806800001` (to `…005`), password `Nepal@123`, OTP `123456` |
| Khalti (test) | ID `9800000000` (to `…005`), MPIN `1111`, OTP `987654` |

The eSewa and Khalti details are the gateways' own public sandbox credentials.

## Features

**For moviegoers**
- Browse films now showing and coming soon, with search by title, cast or director and genre filters
- Pick a date and showtime, then choose seats on a live seat map, with a 3D view from your seat
- Pay with eSewa or Khalti and get a ticket with a QR code
- Save films to a watchlist and see past bookings in your profile

**For admins**
- Revenue and booking statistics with charts
- Add and edit movies, or sync them from TMDB
- Schedule shows across screens with per-format seat pricing
- Manage users, bookings and discount coupons

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Radix UI / shadcn/ui, Framer Motion, Three.js, Recharts, Prisma with PostgreSQL, NextAuth.js, Nodemailer, Zod. Hosted on Vercel.

## Getting started

Requires Node.js 20 or newer, [pnpm](https://pnpm.io) and a PostgreSQL database.

```bash
git clone https://github.com/Aayush0966/book-your-seat.git
cd book-your-seat
pnpm install
cp .env.example .env.local   # then fill it in
pnpm prisma:deploy           # apply migrations and generate the Prisma client
pnpm prisma:seed             # screens, 8 movies, a week of shows, the test user and WELCOME10
pnpm dev
```

Open http://localhost:3000. Every variable is described in [`.env.example`](.env.example).

## Scripts

| Command | Does |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm lint` / `pnpm type-check` / `pnpm format` | ESLint, TypeScript, Prettier |
| `pnpm prisma:migrate <name>` | Create a migration from schema changes |
| `pnpm prisma:seed` | Seed demo data (safe to re-run) |
| `pnpm prisma:studio` | Browse the database |
| `pnpm prisma:cleanup` | Repair old catalogue rows: dry run first, add `-- --apply` to write |

## Project structure

```
prisma/            Schema, migrations, seed and catalogue repair scripts
src/app/           Routes: (user) pages, (admin) dashboard, api/ handlers
src/components/    Booking flow, admin dashboard, auth and UI primitives
src/context/       Booking and show state
src/database/      Prisma queries
src/services/      Payments (eSewa, Khalti), TMDB sync, email
src/lib/           Auth, pricing, seat geometry, helpers
src/validators/    Zod schemas
```

## License

[MIT](LICENSE) © Aayush Budhathoki
