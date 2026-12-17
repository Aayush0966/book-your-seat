import Link from 'next/link';
import { ArrowRight, Mail, MapPin, Ticket } from 'lucide-react';
import { INFO_LINKS, SITE } from '@/lib/site';

const QUICK_LINKS = [
  { href: '/home#movies', label: "What's on" },
  { href: '/ticket-rate', label: 'Ticket rates' },
  { href: '/profile', label: 'My bookings' },
  { href: '/contact', label: 'Contact' },
];

const linkClass = 'group flex items-center text-sm text-gray-400 transition-colors duration-200 hover:text-[#ff4d3d]';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-white/5 bg-black py-16">
      <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-[#ff0000]/5 opacity-50 blur-3xl" />

      <div className="container relative z-10 mx-auto px-4">
        <div className="mb-12 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          <div className="space-y-5">
            <Link href="/home" className="flex w-fit items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-primary">
                <Ticket className="h-4 w-4 text-white" />
              </span>
              <span className="text-xl font-bold text-white">{SITE.name}</span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-gray-400">
              Pick a film, choose your seat, see the view from it in 3D, then pay with eSewa or Khalti.
            </p>
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-gray-300 transition hover:border-white/25 hover:text-white"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.6.2 2.9.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" />
              </svg>
              Source on GitHub
            </a>
          </div>

          <div>
            <h2 className="mb-4 text-lg font-semibold text-white">Quick links</h2>
            <ul className="space-y-2">
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    <ArrowRight className="mr-2 h-3 w-3 text-primary transition-transform group-hover:translate-x-1" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-lg font-semibold text-white">Help & legal</h2>
            <ul className="space-y-2">
              {INFO_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    <ArrowRight className="mr-2 h-3 w-3 text-primary transition-transform group-hover:translate-x-1" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-lg font-semibold text-white">Get in touch</h2>
            <ul className="space-y-3 text-sm">
              <li>
                <a href={`mailto:${SITE.email}`} className="flex items-center text-gray-400 transition hover:text-white">
                  <Mail className="mr-3 h-4 w-4 shrink-0 text-primary" />
                  {SITE.email}
                </a>
              </li>
              <li className="flex items-center text-gray-400">
                <MapPin className="mr-3 h-4 w-4 shrink-0 text-primary" />
                {SITE.location}
              </li>
            </ul>
            <Link
              href="/contact"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-dark-primary"
            >
              Send a message
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-sm text-gray-400 md:flex-row">
          <p>{`© ${year} ${SITE.name}. A demo project; payments run in test mode.`}</p>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500">Pay with</span>
            <span className="rounded-md bg-gradient-to-r from-green-500 to-green-700 px-3 py-1.5 text-xs font-medium text-white">eSewa</span>
            <span className="rounded-md bg-gradient-to-r from-purple-500 to-purple-700 px-3 py-1.5 text-xs font-medium text-white">Khalti</span>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-gray-500">
          Film data and artwork from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </div>
    </footer>
  );
}
