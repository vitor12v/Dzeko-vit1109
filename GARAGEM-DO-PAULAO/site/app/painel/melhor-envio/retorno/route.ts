import { audita, decifra, env, sql } from '@/lib/base'; import { atual, pode } from '@/lib/conta'; import { conecta } from '@/lib/melhorenvio';
/** Volta da autorização. O state cifrado prova que foi este vendedor, nesta sessão, que começou. */
export async function GET(r: Request) { const u = await atual(); if (!u || !pode(u, 'vendedor')) return new Response('Não encontrado', { status: 404 }); const q = new URL(r.url).searchParams, vai = (x: string) => new Response(null, { status: 302, headers: { location: `${env.url}/painel/loja?frete=${x}`, 'cache-control': 'no-store' } });
  let s: any = null; try { s = JSON.parse(decifra(q.get('state') ?? '') ?? 'null'); } catch { /* state inventado */ } const code = q.get('code') ?? '';
  if (process.env.FRETE !== 'melhorenvio' || s?.para !== 'melhorenvio' || s.u !== u.id || !(s.ate > Date.now()) || !code || code.length > 4000) return vai('erro');
  try { await conecta(u.seller_id!, code); await audita(sql, u.id, 'Melhor Envio conectado', 'seller:' + u.seller_id); return vai('ok'); } catch (e) { console.error('Melhor Envio', e instanceof Error ? e.message : ''); return vai('erro'); } }
