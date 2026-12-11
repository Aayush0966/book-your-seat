import { NextResponse } from 'next/server';
import { auth } from '@/auth';

export const proxy = auth((request) => {
  const { pathname, search } = request.nextUrl;
  const signedIn = Boolean(request.auth?.user);
  const needsAccount = ['/profile', '/booking', '/ticket', '/paymentSuccess']
    .some((path) => pathname === path || pathname.startsWith(path + '/'));

  if (signedIn && pathname === '/auth') return NextResponse.redirect(new URL('/home', request.url));
  if (!signedIn && pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (!signedIn && needsAccount) {
    const redirect = new URL('/auth', request.url);
    redirect.searchParams.set('callbackUrl', pathname + search);
    return NextResponse.redirect(redirect);
  }
  return NextResponse.next();
});

export const config = {
  matcher: ['/auth', '/profile/:path*', '/booking/:path*', '/ticket/:path*', '/paymentSuccess/:path*', '/api/booking', '/api/payment', '/api/coupons/validate', '/api/shows'],
};
