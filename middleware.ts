import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { userAgent } from 'next/server';

function isLikelyFilePath(pathname: string): boolean {
  const lastSegment = pathname.split('/').pop() || '';
  return lastSegment.includes('.');
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Firebase Auth helper (popup/redirect): NUNCA forzar trailing slash.
  // Con /__/auth/handler/ los scripts relativos apuntan a
  // /__/auth/handler/handler.js (404) y el login con Google queda pegado.
  if (pathname.startsWith('/__/auth')) {
    if (pathname.length > 1 && pathname.endsWith('/') && !isLikelyFilePath(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = pathname.slice(0, -1);
      return NextResponse.redirect(url, 308);
    }
    return NextResponse.next();
  }

  // Equivalente a trailingSlash: true (skipTrailingSlashRedirect está activo)
  if (!pathname.endsWith('/') && !isLikelyFilePath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = `${pathname}/`;
    return NextResponse.redirect(url, 308);
  }

  const { device } = userAgent(request);
  const isMobile = device.type === 'mobile';
  const url = request.nextUrl.clone();

  // Redirigir usuarios móviles de la raíz a la ruta móvil específica
  if (isMobile && (pathname === '/' || pathname === '')) {
    url.pathname = '/mobile/board/auto-load-board';
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  response.headers.set('x-device-type', isMobile ? 'mobile' : 'desktop');
  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)?'],
};
