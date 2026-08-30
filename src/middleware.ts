import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_PATHS = ['/login', '/signup'];
const PUBLIC_API_PREFIXES = ['/api/auth/'];

// Presence-only check: middleware runs on the Edge runtime and can't use
// `jose`'s Node verification path reliably across all deploy targets, so it
// only checks that a session cookie exists. Every server component/route
// handler still calls getSession()/requireSession() to actually verify and
// read it. This just keeps signed-out users off protected pages early.
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = request.cookies.has('botforge_session');

  const isPublicPath = PUBLIC_PATHS.includes(pathname);
  const isPublicApi = PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (isPublicApi) {
    return NextResponse.next();
  }

  if (!hasSessionCookie && !isPublicPath) {
    const loginUrl = new URL('/login', request.url);
    if (pathname !== '/') loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (hasSessionCookie && isPublicPath) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
