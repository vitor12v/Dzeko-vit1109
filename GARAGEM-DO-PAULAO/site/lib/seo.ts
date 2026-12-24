import type { Metadata } from 'next';
/** Título, descrição, endereço oficial e imagem de compartilhamento de cada página pública. */
export const seo = (titulo: string, desc: string, url: string, img = '/og/loja') => ({ title: titulo, description: desc, alternates: { canonical: url }, openGraph: { title: titulo, description: desc, url, siteName: 'A Garagem do Paulão', locale: 'pt_BR', type: 'website', images: [{ url: img, width: 1200, height: 630, alt: titulo, type: 'image/jpeg' }] }, twitter: { card: 'summary_large_image', title: titulo, description: desc, images: [img] } }) satisfies Metadata;
type V = { preco: number; disponivel: number };
export const menor = (vars: V[]) => { const d = vars.filter(v => v.disponivel > 0), l = (d.length ? d : vars).map(v => v.preco); return { preco: Math.min(...l), varia: new Set(l).size > 1 }; };
/** Muda quando preço, foto ou título mudam: o WhatsApp guarda a imagem pelo endereço. */
export const versao = (a: any) => { const s = [a.titulo, menor(a.vars).preco, menor(a.vars).varia, a.frete_gratis, a.midias.find((m: any) => m.tipo === 'foto')?.chave].join('|'); let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)!) >>> 0; return h.toString(36); };
/** Corta no fim de uma palavra. */
export const resumo = (t: string, max = 155) => { const s = t.replace(/\s+/g, ' ').trim(); return s.length <= max ? s : s.slice(0, max - 1).replace(/[\s,.;:]+\S*$/, '') + '…'; };
/** Fora dos buscadores: o robots pede para não entrar; o proxy.ts ainda responde "noindex". Quem protege é o login. */
export const PRIVADO = /^\/(painel|admin|conta|pedidos|comprar|carrinho|favoritos|entrar|cadastro|codigo|esqueci|nova-senha|documento|teste|api)(\/|$)/;
export const robots = (url: string, teste: boolean) => teste ? 'User-agent: *\nDisallow: /\n' : ['User-agent: *', 'Allow: /', ...['painel', 'admin', 'conta', 'pedidos', 'comprar', 'carrinho', 'favoritos', 'documento', 'api'].map(p => 'Disallow: /' + p), ...['q', 'cond', 'min', 'max', 'marca', 'ordem', 'gratis'].flatMap(p => [`Disallow: /busca?${p}=`, `Disallow: /busca?*&${p}=`]), '', `Sitemap: ${url}/sitemap.xml`, ''].join('\n');
export const mapa = (l: { url: string; em?: Date }[], indice = false) => { const [a, b] = indice ? ['sitemapindex', 'sitemap'] : ['urlset', 'url']; return `<?xml version="1.0" encoding="UTF-8"?>\n<${a} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${l.map(x => `<${b}><loc>${x.url.replace(/&/g, '&amp;')}</loc>${x.em ? `<lastmod>${x.em.toISOString()}</lastmod>` : ''}</${b}>`).join('')}</${a}>\n`; };
