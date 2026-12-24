import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { hash, verify } from '@node-rs/argon2';
import { createHmac, randomInt } from 'node:crypto';
import { aleatorio, audita, cifra, decifra, email, env, Falha, hmac, HTTPS, igual, sha, sql, TESTE } from './base';
import { libera, limitar, tentativa } from './limite';

export type Papel = 'comprador' | 'vendedor' | 'admin';
export type Usuario = { id: string; nome: string; email: string; verificado: boolean; tem2fa: boolean; papeis: Papel[]; seller_id: string | null };
const COOKIE = HTTPS ? '__Host-sessao' : 'sessao', PEND = HTTPS ? '__Host-pendente' : 'pendente', DIAS = 14;
const opc = { httpOnly: true, secure: HTTPS, sameSite: 'lax' as const, path: '/' };
const ARGON = { memoryCost: 19456, timeCost: 2, parallelism: 1 };
export const hashSenha = (s: string) => hash(s, ARGON);
let falso: Promise<string> | undefined;   // e-mail inexistente gasta o mesmo tempo que senha errada

export const ip = async () => { const h = await headers(), n = process.env.IP_CABECALHO; const v = n ? h.get(n) : h.get('x-forwarded-for')?.split(',').at(-1); return (v ?? '').trim().replace(/^::ffff:/, '') || '0.0.0.0'; };

export async function usuarioDaSessao(token: string | undefined): Promise<Usuario | null> {
  if (!token) return null;
  const [u] = await sql<Usuario[]>`select u.id,u.nome,u.email,u.email_verificado_em is not null verificado,u.totp_secreto_cifrado is not null "tem2fa",
      coalesce((select array_agg(papel::text) from usuario_papel p where p.usuario_id=u.id),'{}') papeis,(select id from seller s where s.usuario_id=u.id) seller_id
    from sessao x join usuario u on u.id=x.usuario_id where x.token_hash=${sha(token)} and x.expira_em>now() and u.bloqueado_em is null and u.excluido_em is null`;
  return u ?? null;
}
export const atual = cache(async () => usuarioDaSessao((await cookies()).get(COOKIE)?.value));
/** Em produção, painel e admin só abrem com a verificação em duas etapas ligada. */
export const pode = (u: Usuario, p: Papel) => p !== 'comprador' && !TESTE && !u.tem2fa ? false : p === 'comprador' ? true : p === 'vendedor' ? u.papeis.includes('vendedor') && !!u.seller_id : u.papeis.includes(p);
/** Toda página fechada chama isto. Sem login vai para a entrada; sem papel, a página "não existe". */
export async function exige(p: Papel, voltar = '/'): Promise<Usuario> {
  const u = await atual(); if (!u) redirect('/entrar?voltar=' + encodeURIComponent(voltar));
  if (!pode(u, p)) { if (!TESTE && !u.tem2fa && u.papeis.includes(p)) redirect('/conta'); notFound(); } return u;
}
export async function abreSessao(id: string) {
  const t = aleatorio(); await sql`insert into sessao(token_hash,usuario_id,expira_em) values(${sha(t)},${id},now()+${DIAS}*interval '1 day')`;
  const c = await cookies(); c.set(COOKIE, t, { ...opc, maxAge: DIAS * 86400 }); c.delete(PEND);
}
export async function sair() { const c = await cookies(), t = c.get(COOKIE)?.value; if (t) await sql`delete from sessao where token_hash=${sha(t)}`; c.delete(COOKIE); }

type Pend = { email: string; para: 'cadastro' | 'senha' | '2fa'; ate: number };
export const guardaPendente = async (email: string, para: Pend['para']) => (await cookies()).set(PEND, cifra(JSON.stringify({ email, para, ate: Date.now() + 9e5 })), { ...opc, maxAge: 900 });
export async function pendente(para: Pend['para']) { const p = decifra((await cookies()).get(PEND)?.value ?? ''); if (!p) return null; const d = JSON.parse(p) as Pend; return d.para === para && d.ate > Date.now() ? d.email : null; }

const hc = (uid: string, c: string) => hmac(`codigo:${uid}:${c}`, env.segredo);
export async function mandaCodigo(uid: string, para: string, finalidade: string) {
  const c = String(randomInt(1e6)).padStart(6, '0');
  await sql.begin(async t => {
    await t`update codigo_verificacao set usado_em=now() where usuario_id=${uid} and finalidade=${finalidade} and usado_em is null`;
    await t`insert into codigo_verificacao(usuario_id,finalidade,codigo_hash,expira_em) values(${uid},${finalidade},${hc(uid, c)},now()+interval '10 minutes')`;
    await email(t, para, `Seu código: ${c}`, `Use o código ${c} em A Garagem do Paulão. Ele vale 10 minutos e só funciona uma vez.\n\nSe não foi você, ignore este e-mail.`);
  });
}
/** Uso único, 5 chutes, 10 minutos. Conta o chute antes de comparar. */
export async function confereCodigo(mail: string, finalidade: string, c: string): Promise<string> {
  const erro = new Falha('Código errado ou vencido. Peça outro se precisar.');
  const [r] = await sql`update codigo_verificacao set tentativas=tentativas+1 where tentativas<5 and usado_em is null and expira_em>now() and id=(
    select c.id from codigo_verificacao c join usuario u on u.id=c.usuario_id where lower(u.email)=lower(${mail}) and c.finalidade=${finalidade} and c.usado_em is null order by c.expira_em desc limit 1) returning id,usuario_id,codigo_hash`;
  if (!r || !igual(r.codigo_hash, hc(r.usuario_id, c))) throw erro;
  if (!(await sql`update codigo_verificacao set usado_em=now() where id=${r.id} and usado_em is null returning 1`).length) throw erro;
  return r.usuario_id;
}

export async function cadastrar(nome: string, mail: string, senha: string) {
  await limitar('codigo:' + mail, 4, 900);
  const h = await hashSenha(senha);
  const [u] = await sql`insert into usuario(nome,email,senha_hash) values(${nome},${mail},${h}) on conflict do nothing returning id`;
  if (u) { await sql`insert into consentimento(usuario_id,documento,versao) select ${u.id},'termos e privacidade',coalesce(string_agg(slug||' v'||versao,', ' order by slug),'1') from conteudo where slug in ('termos','privacidade')`; await mandaCodigo(u.id, mail, 'cadastro'); }
  else await email(sql, mail, 'Você já tem conta', 'Alguém tentou criar uma conta com este e-mail, mas ela já existe. Se foi você, é só entrar ou pedir uma nova senha.');
}
export async function conferirSenha(mail: string, senha: string, de: string) {
  const a = `login:${mail}:${de}`, b = `login:${mail}`; await limitar('login-ip:' + de, 60, 900); await tentativa(a, 5); await tentativa(b, 30);
  const [u] = await sql`select id,senha_hash,email_verificado_em,totp_secreto_cifrado,bloqueado_em,excluido_em from usuario where lower(email)=lower(${mail})`;
  const ok = await verify(u?.senha_hash ?? await (falso ??= hashSenha(aleatorio())), senha);
  if (!ok || !u || u.bloqueado_em || u.excluido_em) throw new Falha('E-mail ou senha não conferem.');
  await libera(a, b); return u as unknown as { id: string; email_verificado_em: Date | null; totp_secreto_cifrado: string | null };
}
export async function trocaSenha(uid: string, senha: string) {
  await sql`update usuario set senha_hash=${await hashSenha(senha)}, email_verificado_em=coalesce(email_verificado_em,now()) where id=${uid}`;
  await sql`delete from sessao where usuario_id=${uid}`; await audita(sql, uid, 'senha trocada', 'usuario:' + uid);
}

// Verificação em duas etapas (TOTP, RFC 6238)
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const novoSegredo = () => Array.from({ length: 32 }, () => B32[randomInt(32)]).join('');
export function totp(seg: string, passo: number) {
  let bits = ''; for (const c of seg) bits += B32.indexOf(c).toString(2).padStart(5, '0');
  const k = Buffer.from(bits.match(/.{8}/g)!.map(b => parseInt(b, 2))), m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(passo));
  const h = createHmac('sha1', k).update(m).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
}
export async function confereTotp(uid: string, cif: string, c: string) {
  await tentativa('2fa:' + uid, 5); const s = decifra(cif), p = Math.floor(Date.now() / 30000);
  const achou = s ? [p, p - 1, p + 1].find(x => igual(totp(s, x), c)) : undefined;
  if (achou === undefined) throw new Falha('Código errado.');
  await limitar(`2fa-uso:${uid}:${achou}`, 1, 120); await libera('2fa:' + uid);   // o mesmo código não vale duas vezes
}
