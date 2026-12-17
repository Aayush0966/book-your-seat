import Link from 'next/link';
import { Film, Home, Ticket } from 'lucide-react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

export const metadata = { title: 'Page not found - Book Your Seat' };

export default function NotFound() {
  return (
    <>
      <Navigation />
      <main className="relative flex min-h-[80vh] items-center justify-center overflow-hidden bg-[#0c0708] px-4 pb-16 pt-28 text-white">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.16),transparent_65%)]" />
        <div className="relative max-w-lg text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/5 ring-1 ring-white/10">
            <Film className="h-7 w-7 text-primary" />
          </span>
          <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-primary">Error 404</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight md:text-5xl">This scene was cut</h1>
          <p className="mt-3 text-white/65">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/home" className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:bg-dark-primary">
              <Home className="h-4 w-4" />
              Back to home
            </Link>
            <Link href="/home#movies" className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 font-semibold text-white transition hover:bg-white/10">
              <Ticket className="h-4 w-4" />
              See what&apos;s on
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
