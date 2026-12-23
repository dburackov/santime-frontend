import { NextResponse, type NextRequest } from 'next/server';
import { parseViewMode, VIEW_MODE_COOKIE } from '@/hooks/viewMode';

function resolveStore(host: string) {
  if (host === 'santime.by') return 'santime';
  if (host === 'detenok.by') return 'detenok';
  if (process.env.NODE_ENV === 'development' || process.env.ALLOW_LOCAL_STORES === 'true') {
    if (host === 'detenok.localhost') return 'detenok';
    if (['santime.localhost', 'localhost', '127.0.0.1'].includes(host)) return 'santime';
  }
  return null;
}

export function proxy(request: NextRequest) {
  const host = request.headers.get('host')?.toLowerCase().split(':')[0] ?? '';
  const store = resolveStore(host);
  const url = request.nextUrl.clone();
  const path = url.pathname;
  if (!store || /^\/store(\/|$)/.test(path)) return new NextResponse(null, { status: 404 });
  if (/^\/(api\/)?admin(\/|$)/.test(path)) {
    return store === 'santime' ? NextResponse.next() : new NextResponse(null, { status: 404 });
  }

  const headers = new Headers(request.headers);
  headers.set('X-Store-Code', store);
  const options = { request: { headers } };
  if (path.startsWith('/api/') || path === '/robots.txt' || path === '/sitemap.xml') {
    return NextResponse.next(options);
  }
  const segments = path.split('/').filter(Boolean);
  const [section, slug, view] = segments;
  if (section === 'category' && segments.length === 3 && (view === 'grid' || view === 'list')) {
    return NextResponse.redirect(new URL('/category/' + slug, request.url), 308);
  }
  const hasQuery = Array.from(url.searchParams.keys()).some((key) => key !== '_rsc');
  const useMode = section === 'category' && segments.length === 2 && !hasQuery;
  url.pathname = '/store/' + store + (path === '/' ? '' : path);
  if (useMode) url.pathname += '/' + parseViewMode(request.cookies.get(VIEW_MODE_COOKIE)?.value);
  const response = NextResponse.rewrite(url, options);
  if (useMode) response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = {
  matcher: ['/((?!_next/|.*\\.[^/]+$).*)', '/robots.txt', '/sitemap.xml', '/api/:path*', '/store/:path*', '/admin/:path*', '/product/:path*', '/category/:path*'],
};
