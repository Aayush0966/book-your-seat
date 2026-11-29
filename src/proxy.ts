import { NextRequest, NextResponse } from "next/server"
import {getToken} from 'next-auth/jwt'

const PUBLIC_PAGES = ['/home', '/show', '/ticket-rate', '/contact']

export async function proxy(request: NextRequest) {
  // Skip middleware for service worker and static files
  if (request.nextUrl.pathname === '/sw.js' || 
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
  // (/api/auth is handled in the /api block below and never reaches here.)
  if (token && request.nextUrl.pathname.startsWith('/auth')) {
    return NextResponse.redirect(new URL('/home', request.url))
  }

  if (request.nextUrl.pathname.startsWith('/api')) {
    if (request.nextUrl.pathname.startsWith('/api/admin') ||
        request.nextUrl.pathname.startsWith('/api/auth') ||
        request.nextUrl.pathname.startsWith('/api/sync-movies') ||
        request.nextUrl.pathname.startsWith('/api/cleanup-expired-bookings')) {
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
    const isAuthPage = path.startsWith('/auth') || path.startsWith('/api/auth')
    // Visitors can browse the catalogue, movie pages and prices without an
    // account; signing in is only needed to book, pay or see tickets.
    const isPublicPage = PUBLIC_PAGES.some(p => path === p || path.startsWith(p + '/'))
    if (!isAuthPage && !isPublicPage) {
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
