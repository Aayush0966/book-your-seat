import Link from 'next/link';
import Brand from './Brand';

export default function Footer() {
  return (
    <footer className="border-t border-line bg-canvas">
      <div className="cinema-wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-9">
        <Brand />
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-5 text-sm text-muted sm:gap-7">
          <Link className="hover:text-ink" href="/home#movies">Movies</Link>
          <Link className="hover:text-ink" href="/ticket-rate">Ticket prices</Link>
          <Link className="hover:text-ink" href="/contact">Contact</Link>
        </nav>
        <p className="text-sm text-muted">© {new Date().getFullYear()} BookYourSeat</p>
      </div>
    </footer>
  );
}
