import { NextResponse, type NextRequest } from 'next/server';
import { parseViewMode, VIEW_MODE_COOKIE } from '@/hooks/viewMode';

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const segments = url.pathname.split('/').filter(Boolean);
  const [, slug, view] = segments;

  // Внутренние варианты ISR доступны покупателю только через публичный URL категории.
  if (segments.length === 3 && (view === 'grid' || view === 'list')) {
    url.pathname = `/category/${slug}`;
    return NextResponse.redirect(url, 308);
  }

  const hasQuery = Array.from(url.searchParams.keys()).some((key) => key !== '_rsc');
  if (segments.length !== 2 || hasQuery) return NextResponse.next();

  const mode = parseViewMode(request.cookies.get(VIEW_MODE_COOKIE)?.value);
  url.pathname = `/category/${slug}/${mode}`;
  const response = NextResponse.rewrite(url);
  // HTML зависит от куки, поэтому общий HTTP-кэш не должен смешивать сетку и список.
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = {
  matcher: '/category/:path*',
};
