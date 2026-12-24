import { env, sql } from '@/lib/base'; import { mapa } from '@/lib/seo'; export const dynamic = 'force-dynamic';
// Até 40 mil endereços num arquivo só. Passou disso, vira um índice com partes (?p=1, ?p=2...).
const POR = 40000;
export async function GET(r: Request) {
  const pt = new URL(r.url).searchParams.get('p'), p = /^\d{1,4}$/.test(pt ?? '') ? +pt! : 0, [{ n }] = await sql`select count(*)::int n from anuncio where status='ativo'`, partes = Math.max(1, Math.ceil(n / POR)), xml = (t: string) => new Response(t, { headers: { 'content-type': 'application/xml; charset=utf-8' } }); if (pt !== null && (p < 1 || p > partes)) return new Response(null, { status: 404 });
  if (partes > 1 && !p) return xml(mapa(Array.from({ length: partes }, (_, i) => ({ url: `${env.url}/sitemap.xml?p=${i + 1}` })), true));
  const k = Math.max(1, p), [prods, cats, pags] = await Promise.all([sql`select id,atualizado_em em from anuncio where status='ativo' order by criado_em,id limit ${POR} offset ${(k - 1) * POR}`, k > 1 ? [] : sql`select c.slug,max(a.atualizado_em) em from categoria c join categoria f on f.id=c.id or f.pai_id=c.id join anuncio a on a.categoria_id=f.id and a.status='ativo' group by c.id order by c.slug`, k > 1 ? [] : sql`select slug,publicado_em em from conteudo where publicado_em is not null order by slug`]);
  const ult = [...cats].map(c => +c.em).sort((a, b) => b - a)[0]; return xml(mapa([...(k > 1 ? [] : [{ url: env.url + '/', em: ult ? new Date(ult) : undefined }]), ...cats.map(c => ({ url: `${env.url}/busca?cat=${c.slug}`, em: c.em })), ...prods.map(a => ({ url: `${env.url}/produto/${a.id}`, em: a.em })), ...pags.map(c => ({ url: `${env.url}/ajuda/${c.slug}`, em: c.em }))]));
}
