import 'server-only';
import { cookies } from 'next/headers';
import { Falha, HTTPS, sql, type T } from './base';
import type { Usuario } from './conta';
export type Linha = { v: string; q: number };
export type Item = { v: string; q: number; anuncio_id: string; seller_id: string; titulo: string; variacao: string; preco: number; disponivel: number; ativo: boolean; frete_gratis: boolean; peso_g: number; altura: number; largura: number; comprimento: number; foto: string | null; cep_origem: string };
const NOME = 'sacola', UUID = /^[0-9a-f-]{36}$/;
async function doCookie(): Promise<Linha[]> { try { const a = JSON.parse((await cookies()).get(NOME)?.value ?? '[]'); return Array.isArray(a) ? a.filter(x => UUID.test(x?.v) && Number.isInteger(x?.q) && x.q > 0 && x.q < 100).slice(0, 30).map(({ v, q }) => ({ v, q })) : []; } catch { return []; } }
const gravaCookie = async (l: Linha[]) => (await cookies()).set(NOME, JSON.stringify(l), { httpOnly: true, sameSite: 'lax', secure: HTTPS, path: '/', maxAge: 30 * 86400 });
export const linhas = async (u: Usuario | null): Promise<Linha[]> => u ? (await sql`select variacao_id v,quantidade q from carrinho_item where usuario_id=${u.id} order by variacao_id`) as unknown as Linha[] : doCookie();
export async function poe(u: Usuario | null, v: string, q: number, somar: boolean) {
  const [x] = await carrega(sql, [{ v, q: 1 }]); if (!x?.ativo) throw new Falha('Este produto não está mais à venda.');
  const todas = await linhas(u), antes = todas.find(l => l.v === v)?.q ?? 0; if (!antes && todas.length >= 30) throw new Falha('O carrinho aceita até 30 produtos diferentes.');
  const n = Math.min(somar ? antes + q : q, 99);
  if (n > 0 && n > x.disponivel) throw new Falha(x.disponivel > 0 ? `Só temos ${x.disponivel} em estoque.` : 'Este produto acabou.', 'qtd');
  if (!u) { const l = (await doCookie()).filter(l => l.v !== v); return gravaCookie(n > 0 ? [...l, { v, q: n }] : l); }
  if (n > 0) await sql`insert into carrinho_item values(${u.id},${v},${n}) on conflict(usuario_id,variacao_id) do update set quantidade=excluded.quantidade`;
  else await sql`delete from carrinho_item where usuario_id=${u.id} and variacao_id=${v}`;
}
export async function tira(u: Usuario | null, v: string) { if (u) await sql`delete from carrinho_item where usuario_id=${u.id} and variacao_id=${v}`; else await gravaCookie((await doCookie()).filter(l => l.v !== v)); }
/** Ao entrar, o que estava na sacola do visitante passa para a conta. */
export async function junta(uid: string) {
  for (const l of await doCookie()) await sql`insert into carrinho_item select ${uid},id,${l.q} from variacao where id=${l.v} on conflict do nothing`;
  (await cookies()).delete(NOME);
}
export async function carrega(t: T | typeof sql, l: Linha[], trava = false): Promise<Item[]> {
  if (!l.length) return [];
  if (trava) await t`select 1 from variacao where id=any(${l.map(x => x.v)}) order by id for update`;
  const r = await t`select v.id v,a.id anuncio_id,a.seller_id,a.titulo,v.nome variacao,preco_atual(v)::bigint preco,v.estoque-v.reservado disponivel,a.status='ativo' and v.ativa and s.suspenso_em is null ativo,a.frete_gratis,a.peso_g,
      a.altura_cm altura,a.largura_cm largura,a.comprimento_cm comprimento,s.cep_origem,(select chave from midia m where m.anuncio_id=a.id and tipo='foto' order by ordem limit 1) foto
    from variacao v join anuncio a on a.id=v.anuncio_id join seller s on s.id=a.seller_id where v.id=any(${l.map(x => x.v)}) order by a.titulo,v.id`;
  return r.map(x => ({ ...x, q: l.find(y => y.v === x.v)!.q })) as unknown as Item[];
}
