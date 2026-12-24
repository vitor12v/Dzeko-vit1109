import { NextResponse, type NextRequest } from 'next/server'; import { PRIVADO } from '@/lib/seo';
export async function proxy(req: NextRequest) {
  // Corpo grande só onde se envia arquivo: anúncio e documento no painel, foto de avaliação no pedido.
  if (req.method === 'POST') {
    const p = req.nextUrl.pathname, max = p.startsWith('/painel/') ? 3e7 : p.startsWith('/pedidos/') ? 9e6 : 1e6; let n = +(req.headers.get('content-length') ?? NaN);
    if (Number.isNaN(n)) { n = 0; const r = req.body?.getReader(); while (r) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > max) { r.cancel().catch(() => {}); break; } } }   // tamanho não declarado: conta
    if (n > max) return new NextResponse(null, { status: 413 });
  }
  const nonce = btoa(crypto.randomUUID()), dev = process.env.NODE_ENV === 'development';
  // Só a página do cartão fala com o Mercado Pago, e só quando ele está ligado.
  const mp = process.env.PAGAMENTO === 'mercadopago' && /^\/pedidos\/\d+\/cartao$/.test(req.nextUrl.pathname) ? ' https://*.mercadopago.com https://*.mercadolibre.com https://http2.mlstatic.com' : '';
  const ga = /^G-[A-Z0-9]{4,20}$/.test(process.env.GA4_ID ?? '') ? ' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com' : '';   // Google Analytics, só com o código configurado
  const csp = `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}; style-src 'self' 'unsafe-inline'${mp}; img-src 'self' data:${mp}${ga}; media-src 'self'; font-src 'self'${mp}; connect-src 'self'${mp}${ga};${mp && ` frame-src${mp};`} object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
  const h = new Headers(req.headers); h.set('x-nonce', nonce); h.set('content-security-policy', csp); const r = NextResponse.next({ request: { headers: h } }); r.headers.set('Content-Security-Policy', csp); if (PRIVADO.test(req.nextUrl.pathname)) r.headers.set('X-Robots-Tag', 'noindex, nofollow'); if (process.env.APP_URL?.startsWith('https')) r.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains'); return r;
}
export const config = { matcher: ['/((?!_next/static|midia/|icone|favicon|og/).*)'] };
