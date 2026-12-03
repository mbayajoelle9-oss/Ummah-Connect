import { NextRequest, NextResponse } from 'next/server';

export function middleware(req: NextRequest) {
  const logged = req.cookies.has('uc_access') || req.cookies.has('uc_refresh');
  if (!logged && !req.nextUrl.pathname.startsWith('/login')) return NextResponse.redirect(new URL('/login', req.url));
  return NextResponse.next();
}
export const config = { matcher: ['/((?!api|_next|favicon.ico).*)'] };
