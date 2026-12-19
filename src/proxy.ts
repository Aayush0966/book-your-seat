import { NextRequest, NextResponse } from "next/server"
import {getToken} from 'next-auth/jwt'

// Pages that need a signed-in user. Everything else (the catalogue, movie
// pages, prices, info pages and the 404 page) is open to visitors.
const PRIVATE_PAGES = ['/profile', '/booking', '/ticket', '/paymentSuccess', '/paymentFailure']
// Public API routes (no session needed).
// /api/tmdb is the allowlisted TMDB proxy (search/movie, movie/upcoming
// only); the key stays server-side, and the admin dashboard that calls it
// uses its own admin token, not a NextAuth session.
const PUBLIC_API = ['/api/admin', '/api/auth', '/api/sync-movies', '/api/cleanup-expired-bookings', '/api/contact', '/api/tmdb']

export async function proxy(request: NextRequest) {
  // Skip middleware for service worker and static files
  if (request.nextUrl.pathname === '/sw.js' ||
      request.nextUrl.pathname === '/sitemap.xml' ||
      request.nextUrl.pathname === '/robots.txt' ||
      request.nextUrl.pathname.startsWith('/_next/static') ||
      request.nextUrl.pathname.startsWith('/static/') ||
      request.nextUrl.pathname.match(/\.(ico|png|jpg|jpeg|gif|svg|webp|js|css|woff|woff2)$/)) {
    return NextResponse.next()
  }

  const token = await getToken({ req: request, secureCookie: process.env.APP_ENV == 'production', secret: process.env.NEXTAUTH_SECRET })
  
  if (request.nextUrl.pathname === '/') {
    return NextResponse.redirect(new URL('/home', request.url))
  }

  // Logged-in users shouldn't see the login/signup page - send them home.
  // Password reset (/auth/forgot-password) stays reachable when signed in.
  if (token && request.nextUrl.pathname === '/auth') {
    return NextResponse.redirect(new URL('/home', request.url))
  }

  if (request.nextUrl.pathname.startsWith('/api')) {
    if (PUBLIC_API.some(p => request.nextUrl.pathname.startsWith(p))) {
      return NextResponse.next()
    }
    if (!token) {
      return new NextResponse(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { 'content-type': 'application/json' } }
      )
    }
  }

  if (!token) {
    const path = request.nextUrl.pathname
    // Visitors can browse without an account; signing in is only needed to
    // book, pay or see tickets.
    const isPrivatePage = PRIVATE_PAGES.some(p => path === p || path.startsWith(p + '/'))
    if (isPrivatePage) {
      const redirectUrl = new URL('/auth', request.url)
      redirectUrl.searchParams.set('callbackUrl', request.url)
      return NextResponse.redirect(redirectUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public|admin|sw.js|manifest.json).*)',
  ],
}
