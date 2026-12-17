'use client'
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

import { Menu, X } from 'lucide-react';
import ProfileDropdown from './ProfileDropdown';
import { getSession } from 'next-auth/react';
import { Session } from 'next-auth';
import { useRouter, usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

interface NavItem {
  name: string;
  path: string;
}

const Navigation = () => {
  const [mobileDropdown, setMobileDropdown] = React.useState<boolean>(false);
  const [scrolled, setScrolled] = React.useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { status } = useSession();
  const signedIn = status === 'authenticated';
  const signInHref = `/auth?callbackUrl=${encodeURIComponent(pathname || '/home')}`;
  const isActive = (path: string) => pathname === path || (!!pathname && pathname.startsWith(path + '/'));
  const navItems: NavItem[] = [
    {name:'Home', path:'/home'},
    {name: 'Contact', path: '/contact'},
    {name: 'Ticket rate', path: '/ticket-rate'}
  ];
    const navigate = useRouter();

  // Prefetch handler for hover events
  const handleNavItemHover = React.useCallback((path: string) => {
    router.prefetch(path);
  }, [router]);

  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    // Pages can open already scrolled (Back, anchors, restored scroll).
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [pathname]);

  return (
    <header className={`w-full fixed top-0 z-50 text-white transition-all duration-300 ${
      scrolled || mobileDropdown
        ? 'bg-[#0c0708]/85 backdrop-blur-lg shadow-lg shadow-black/40 border-b border-white/5'
        : 'bg-gradient-to-b from-black/70 to-transparent'
    }`}>
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex justify-between h-16 md:h-20 items-center">
          <Link
            href="/home"
            prefetch={true}
            onMouseEnter={() => handleNavItemHover('/home')}
            className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md group"
          >
            <div className="relative overflow-hidden">
              <Image
                src="/logo.png"
                width={160}
                height={120}
                alt="Company Logo"
                className="w-[120px] md:w-[150px] h-auto brightness-0 invert transform transition-all duration-300 group-hover:scale-105"
                priority
              />
            </div>
          </Link>

          <div className="hidden md:flex items-center space-x-10">
            {navItems.map(item => (
              <Link
                key={item.path}
                href={item.path}
                prefetch={true}
                onMouseEnter={() => handleNavItemHover(item.path)}
                aria-current={isActive(item.path) ? 'page' : undefined}
                className={`relative text-white/80 hover:text-white group px-2 py-2 ${
                  isActive(item.path) ? 'text-primary' : ''
                }`}
              >
                <span className={`relative z-10 transition-colors duration-300 ${
                  isActive(item.path) ? 'text-primary' : 'group-hover:text-white'
                }`}>
                  {item.name}
                </span>
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-primary rounded-full transition-all duration-300 ${
                    isActive(item.path) ? 'w-full opacity-100' : 'w-0 opacity-0'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`absolute inset-0 w-full h-full bg-primary/5 rounded-lg transition-transform duration-300 ${
                    isActive(item.path) ? 'scale-100' : 'scale-0'
                  }`}
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>

          <div className="hidden md:flex min-w-[84px] items-center justify-end space-x-4">
            {status === 'loading' ? (
              // Same footprint as the button, so nothing jumps when the session arrives.
              <span className="h-9 w-[84px] animate-pulse rounded-full bg-white/10" aria-hidden="true" />
            ) : signedIn ? (
              <ProfileDropdown />
            ) : (
              <Link href={signInHref} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-white/90">
                Sign in
              </Link>
            )}
          </div>

          <Button
            variant="ghost"
            className="md:hidden p-2 text-white hover:bg-white/10 hover:text-white transition-colors duration-300"
            aria-expanded={mobileDropdown}
            aria-controls="mobile-menu"
            aria-label={mobileDropdown ? "Close menu" : "Open menu"}
            onClick={() => setMobileDropdown(!mobileDropdown)}
          >
            {mobileDropdown ? (
              <X className="h-6 w-6 transform rotate-0 transition-transform duration-300" />
            ) : (
              <Menu className="h-6 w-6 transform rotate-0 transition-transform duration-300" />
            )}
          </Button>
        </div>

        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ${
            mobileDropdown ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="px-2 py-3 space-y-2 mb-4">
            {navItems.map(item => (
              <Link
                key={item.path}
                href={item.path}
                prefetch={true}
                onMouseEnter={() => handleNavItemHover(item.path)}
                className={`block px-4 py-2 rounded-lg transition-all duration-300 relative overflow-hidden group ${
                  isActive(item.path)
                    ? 'text-primary bg-primary/5'
                    : 'text-white/80 hover:text-white hover:bg-white/5'
                }`}
                onClick={() => setMobileDropdown(false)}
              >
                <span className="relative z-10">{item.name}</span>
                <div className={`absolute inset-0 bg-primary/5 transform transition-transform duration-300 ${
                  isActive(item.path)
                    ? 'translate-x-0'
                    : '-translate-x-full group-hover:translate-x-0'
                }`} />
              </Link>
            ))}

            {status === 'loading' ? null : signedIn ? (
              <>
                <Link href="/profile" onClick={() => setMobileDropdown(false)} className="block px-4 py-2 rounded-lg text-white/80 hover:text-white hover:bg-white/5">
                  My bookings
                </Link>
                <Button
                  onClick={() => {
                    signOut();
                    setMobileDropdown(false);
                  }}
                  className="w-full mt-2 bg-primary hover:bg-primary/90 transition-all duration-300"
                >
                  Log Out
                </Button>
              </>
            ) : (
              <Link href={signInHref} onClick={() => setMobileDropdown(false)} className="mt-2 block w-full rounded-lg bg-white py-2.5 text-center font-semibold text-black">
                Sign in
              </Link>
            )}

          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navigation;