import { NextResponse, type NextRequest } from 'next/server';
export function proxy(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID()), dev = process.env.NODE_ENV === 'development';
  const csp = `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
  const h = new Headers(req.headers); h.set('x-nonce', nonce); h.set('content-security-policy', csp); const r = NextResponse.next({ request: { headers: h } }); r.headers.set('Content-Security-Policy', csp); if (process.env.APP_URL?.startsWith('https')) r.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains'); return r;
}
export const config = { matcher: ['/((?!_next/static|midia/|icone).*)'] };
