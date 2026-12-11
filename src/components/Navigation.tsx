'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, UserRound, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import Brand from './Brand';

const links = [
  { label: 'Movies', href: '/home' },
  { label: 'Ticket prices', href: '/ticket-rate' },
  { label: 'Contact', href: '/contact' },
];

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const { status } = useSession();
  const signedIn = status === 'authenticated';
  const accountHref = signedIn ? '/profile' : `/auth?callbackUrl=${encodeURIComponent(path || '/home')}`;
  const active = (href: string) => path === href || (href === '/home' && path.startsWith('/show/'));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-md">
      <nav aria-label="Main navigation" className="cinema-wrap flex h-[68px] items-center justify-between gap-4">
        <Brand />
        <div className="hidden h-full items-center gap-9 md:flex">
          {links.map(({ label, href }) => (
            <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} className="nav-link">
              {label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Link href={accountHref} className="cinema-button cinema-button-outline !min-h-9 !px-2 text-sm sm:!px-3.5">
            <UserRound size={15} className="hidden sm:block" aria-hidden="true" />
            {signedIn ? 'My account' : 'Sign in'}
          </Link>
          {signedIn && <button className="hidden px-2 text-sm text-muted hover:text-ink md:block" onClick={() => signOut({ redirectTo: '/home' })}>Sign out</button>}
          <button
            type="button"
            className="grid size-9 place-items-center rounded-md border border-line md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="cinema-wrap grid gap-1 border-t border-line py-3 md:hidden">
          {links.map(({ label, href }) => (
            <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-muted aria-[current=page]:text-primary">
              {label}
            </Link>
          ))}
          {signedIn && <button className="px-3 py-2 text-left text-muted" onClick={() => signOut({ redirectTo: '/home' })}>Sign out</button>}
        </div>
      )}
    </header>
  );
}
