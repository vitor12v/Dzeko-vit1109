import 'server-only';
import { cache } from 'react';
import { audita, Falha, sql } from './base'; import type { Contato } from './contato';
export type Cartao = { id: string; titulo: string; preco: number; de: number | null; foto: string | null; frete_gratis: boolean; condicao: string; nota: number | null; notas: number; disponivel: number };
const CART = sql`select a.id,a.titulo,a.frete_gratis,a.condicao,p.preco,p.de,p.disponivel,(select chave from midia m where m.anuncio_id=a.id and m.tipo='foto' order by ordem limit 1) foto,n.nota,coalesce(n.notas,0) notas`;
const DE = sql`from anuncio a join seller s on s.id=a.seller_id and s.suspenso_em is null
  join lateral (select preco_atual(v)::bigint preco,case when preco_atual(v)<v.preco then v.preco end de,(sum(greatest(v.estoque-v.reservado,0)) over())::int disponivel from variacao v where v.anuncio_id=a.id and v.ativa order by (v.estoque-v.reservado>0) desc,preco_atual(v) limit 1) p on true
  left join lateral (select round(avg(r.nota_produto),1)::float nota,count(*)::int notas from avaliacao r join pedido_item i on i.id=r.pedido_item_id join variacao v on v.id=i.variacao_id where v.anuncio_id=a.id) n on true`;
export const POR = 24;
export type Filtro = { q?: string; cat?: string; cond?: string; min?: string; max?: string; marca?: string; gratis?: string; oferta?: string; ordem?: string; pag?: string };
export async function buscar(f: Filtro) {
  const q = (f.q ?? '').trim().slice(0, 100), din = (s?: string) => /^\d{1,7}$/.test(s ?? '') ? +s! * 100 : null, min = din(f.min), max = din(f.max), pag = Math.min(500, Math.max(1, parseInt(f.pag ?? '1') || 1));
  const onde = sql`where a.status='ativo' ${q ? sql`and (a.busca @@ websearch_to_tsquery('portuguese',sem_acento(${q})) or position(sem_acento(${q}) in sem_acento(a.titulo))>0 or word_similarity(sem_acento(${q}),sem_acento(a.titulo))>0.45)` : sql``}
    ${f.cat ? sql`and a.categoria_id in (select id from categoria where slug=${f.cat} or pai_id=(select id from categoria where slug=${f.cat}))` : sql``} ${f.cond === 'novo' || f.cond === 'usado' ? sql`and a.condicao=${f.cond}` : sql``}
    ${min ? sql`and p.preco>=${min}` : sql``} ${max ? sql`and p.preco<=${max}` : sql``} ${f.marca ? sql`and a.marca=${f.marca}` : sql``} ${f.gratis ? sql`and a.frete_gratis` : sql``} ${f.oferta ? sql`and p.de is not null` : sql``}`;
  const ordem = f.ordem === 'menor' ? sql`p.preco` : f.ordem === 'maior' ? sql`p.preco desc` : f.ordem === 'novos' ? sql`a.criado_em desc` : q ? sql`ts_rank(a.busca,websearch_to_tsquery('portuguese',sem_acento(${q})))+word_similarity(sem_acento(${q}),sem_acento(a.titulo)) desc` : sql`(p.disponivel>0) desc,a.criado_em desc`;
  const [itens, [n]] = await Promise.all([sql<Cartao[]>`${CART} ${DE} ${onde} order by ${ordem},a.id limit ${POR} offset ${(pag - 1) * POR}`, sql`select count(*)::int n ${DE} ${onde}`]);
  return { itens, total: n.n as number, pag, paginas: Math.max(1, Math.ceil(n.n / POR)) };
}
export const porIds = async (ids: string[]) => { if (!ids.length) return []; const r = await sql<Cartao[]>`${CART} ${DE} where a.status='ativo' and a.id=any(${ids})`; return ids.map(i => r.find(x => x.id === i)).filter(Boolean) as Cartao[]; };
export const ofertas = () => sql<Cartao[]>`${CART} ${DE} left join promo_oferta o on o.anuncio_id=a.id where a.status='ativo' and p.de is not null and p.disponivel>0 order by o.ordem nulls last,(1-p.preco::float/p.de) desc limit 5`;
export const maisVendidos = () => sql<Cartao[]>`${CART} ${DE} join lateral (select coalesce(sum(i.quantidade),0) v from pedido_item i join variacao v on v.id=i.variacao_id join pedido pe on pe.id=i.pedido_id where v.anuncio_id=a.id and pe.status not in ('aguardando_pagamento','cancelado')) z on z.v>0 where a.status='ativo' order by z.v desc,a.id limit 5`;
export const novidades = () => sql<Cartao[]>`${CART} ${DE} where a.status='ativo' and p.disponivel>0 order by a.criado_em desc,a.id limit 10`;
export const relacionados = (id: string, cat: string | null) => sql<Cartao[]>`${CART} ${DE} where a.status='ativo' and a.id<>${id} order by (a.categoria_id is not distinct from ${cat}) desc,(p.disponivel>0) desc,a.id limit 5`;
export const categorias = cache(() => sql<{ id: string; pai_id: string | null; nome: string; slug: string }[]>`select id,pai_id,nome,slug from categoria order by nome`);
/** O que a loja deixou público: contato e dados da empresa. */
export const contato = cache(async (): Promise<Contato> => { const [s] = await sql`select configuracao c from seller order by nome limit 1`, c = s?.c ?? {}; return { whatsapp: c.whatsapp, email: c.email, razao: c.razao, cnpj: c.cnpj, endereco_publico: c.endereco_publico, horario: c.horario }; });
export const sugestoes = (q: string) => sql<{ id: string; titulo: string }[]>`select a.id,a.titulo from anuncio a where a.status='ativo' and (position(sem_acento(${q}) in sem_acento(a.titulo))>0 or word_similarity(sem_acento(${q}),sem_acento(a.titulo))>0.45) order by position(sem_acento(${q}) in sem_acento(a.titulo))=0,a.titulo limit 7`;
export type Var = { id: string; nome: string; preco: number; de: number | null; disponivel: number };
export const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const produto = cache(async (id: string) => {
  if (!UUID.test(id)) return null;
  const [a] = await sql`select a.*,c.nome categoria,c.slug categoria_slug,s.nome loja,s.configuracao loja_c from anuncio a join seller s on s.id=a.seller_id left join categoria c on c.id=a.categoria_id where a.id=${id} and a.status in ('ativo','pausado') and s.suspenso_em is null`; if (!a) return null;
  const [vars, midias, perguntas, avaliacoes, [rep]] = await Promise.all([
    sql<Var[]>`select v.id,v.nome,preco_atual(v)::bigint preco,case when preco_atual(v)<v.preco then v.preco end de,greatest(v.estoque-v.reservado,0) disponivel from variacao v where anuncio_id=${id} and ativa order by ordem,nome`,
    sql<{ chave: string; tipo: string; alt: string | null }[]>`select chave,tipo,alt from midia where anuncio_id=${id} order by ordem`,
    sql`select id,texto,resposta from pergunta where anuncio_id=${id} order by criada_em desc limit 30`,
    sql`select r.nota_produto,r.texto,r.foto,r.criada_em,split_part(u.nome,' ',1) nome from avaliacao r join pedido_item i on i.id=r.pedido_item_id join variacao v on v.id=i.variacao_id join usuario u on u.id=r.usuario_id where v.anuncio_id=${id} order by r.criada_em desc limit 20`,
    sql`select * from reputacao where seller_id=${a.seller_id}`]);
  return { ...(a as any), vars, midias, perguntas, avaliacoes, rep } as any;
});

export type Anuncio = { titulo: string; descricao: string; categoria: string; outra: string; condicao: string; marca: string; garantia: string; ficha: string; prazo: number; peso: number; altura: number; largura: number; comprimento: number; frete_gratis: boolean; vars: { id: string; nome: string; preco: number; promo: number | null; estoque: number; antes?: number }[] };
export async function salvaAnuncio(seller: string, id: string | null, d: Anuncio, midias: { chave: string; tipo: string }[], publicar: boolean) {
  if (!d.categoria && !d.outra) throw new Falha('Escolha uma categoria ou escreva uma nova.'); if (!d.vars.length) throw new Falha('Cadastre preço e estoque.');
  for (const v of d.vars) if (v.promo && v.promo >= v.preco) throw new Falha('O preço promocional precisa ser menor que o preço.');
  const ficha = Object.fromEntries(d.ficha.split('\n').map(l => l.split(':')).filter(x => x.length > 1 && x[0].trim()).slice(0, 40).map(([k, ...v]) => [k.trim().slice(0, 60), v.join(':').trim().slice(0, 200)]));
  return sql.begin(async t => {
    if (d.categoria && !(await t`select 1 from categoria where id=${d.categoria}`).length) throw new Falha('Categoria inválida.');
    let sug: string | null = null; if (!d.categoria) [{ id: sug }] = await t`insert into categoria_sugerida(seller_id,nome) values(${seller},${d.outra}) returning id` as unknown as { id: string }[];
    const campos = { titulo: d.titulo, descricao: d.descricao, categoria_id: d.categoria || null, categoria_sugerida_id: sug, condicao: d.condicao, marca: d.marca || null, garantia: d.garantia || null, ficha: t.json(ficha), prazo_postagem_dias: d.prazo, peso_g: d.peso, altura_cm: d.altura, largura_cm: d.largura, comprimento_cm: d.comprimento, frete_gratis: d.frete_gratis };
    if (id) { const [a] = await t`select status from anuncio where id=${id} and seller_id=${seller} and status<>'excluido' for update`; if (!a) throw new Falha('Anúncio não encontrado.'); if (a.status === 'reprovado') throw new Falha('Anúncio reprovado: fale com o admin.'); await t`update anuncio set ${t({ ...campos, ...(sug ? { status: 'em_analise' } : {}) })} where id=${id}`; }
    else [{ id }] = await t`insert into anuncio ${t({ ...campos, seller_id: seller })} returning id` as unknown as { id: string }[];
    const fica: string[] = [];
    for (const [i, v] of d.vars.entries()) {
      if (v.id) { const r = await t`update variacao set nome=${v.nome},preco=${v.preco},preco_promocional=${v.promo},estoque=estoque+${v.estoque - (v.antes ?? v.estoque)}::int,ordem=${i} where id=${v.id} and anuncio_id=${id} and reservado<=estoque+${v.estoque - (v.antes ?? v.estoque)}::int returning id`; if (!r.length) throw new Falha('O estoque não pode ficar menor que o já reservado em pedidos.'); fica.push(v.id); }
      else fica.push((await t`insert into variacao(anuncio_id,nome,preco,preco_promocional,estoque,ordem) values(${id},${v.nome},${v.preco},${v.promo},${v.estoque},${i}) returning id`)[0].id);
    }
    await t`update variacao set ativa=false where anuncio_id=${id} and id<>all(${fica})`;
    const [m] = await t`select coalesce(max(ordem),-1)::int n,count(*)::int q from midia where anuncio_id=${id}`; if (m.q + midias.length > 12) throw new Falha('Até 12 fotos e vídeos por anúncio.');
    for (const [i, x] of midias.entries()) await t`insert into midia(anuncio_id,chave,tipo,alt,ordem) values(${id},${x.chave},${x.tipo},${d.titulo},${m.n + 1 + i})`;
    if (publicar) { if (!(await t`select 1 from midia where anuncio_id=${id} and tipo='foto'`).length) throw new Falha('Coloque pelo menos uma foto.'); await t`update anuncio set status=${sug ? 'em_analise' : 'ativo'} where id=${id}`; }
    const [dono] = await t`select usuario_id from seller where id=${seller}`; await audita(t, dono.usuario_id, 'anúncio salvo', 'anuncio:' + id, { seller }); return { id: id!, sugerida: !!sug };
  });
}
