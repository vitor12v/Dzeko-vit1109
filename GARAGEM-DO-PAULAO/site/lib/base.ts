import 'server-only';
import postgres from 'postgres';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const falta = (n: string): never => { throw new Error(`Variável de ambiente ausente: ${n}`); };
export const env = {
  get db() { return process.env.DATABASE_URL ?? falta('DATABASE_URL'); },
  url: (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  get segredo() { const s = process.env.SEGREDO_CIFRA ?? ''; return s.length >= 32 ? s : falta('SEGREDO_CIFRA (32+ caracteres)'); },
  get webhook() { const s = process.env.WEBHOOK_SECRET ?? ''; return s.length >= 32 ? s : falta('WEBHOOK_SECRET (32+ caracteres)'); },
  arquivos: process.env.ARMAZENAMENTO ?? './armazenamento',
};
export const HTTPS = env.url.startsWith('https://');
export const TESTE = process.env.MODO === 'teste';
// Trava: simulador de pagamento nunca roda num endereço público.
if (TESTE && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(env.url)) throw new Error('MODO=teste só roda em localhost');

const g = globalThis as unknown as { _sql?: postgres.Sql };
export const sql: postgres.Sql = g._sql ??= postgres(env.db, { max: 10, onnotice: () => {}, types: { bigint: { to: 20, from: [20], parse: (x: string) => Number(x), serialize: (x: unknown) => String(x) } } as never });
export type T = postgres.TransactionSql;
/** Transação que informa ao banco quem está mudando o status do pedido. */
export const tx = <R>(origem: string, f: (t: T) => Promise<R>): Promise<R> =>
  sql.begin(async t => { await t`select set_config('app.origem', ${origem}, true)`; return f(t); }) as Promise<R>;

/** Erro que pode ser mostrado ao usuário. Qualquer outro vira mensagem genérica. */
export class Falha extends Error { constructor(m: string, public campo?: string) { super(m); } }
/** "1 venda", "2 vendas" */
export const conta = (n: number, um: string, varios = um + 's') => `${n} ${n === 1 ? um : varios}`;
export const reais = (c: number) => ((c || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const dataHora = (d: Date | string) => new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
export const dia = (d: Date | string) => new Date(d).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

export const aleatorio = (n = 32) => randomBytes(n).toString('hex');
export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const hmac = (s: string, chave: string) => createHmac('sha256', chave).update(s).digest('hex');
export const igual = (a: string, b: string) => { const x = Buffer.from(sha(a)), y = Buffer.from(sha(b)); return timingSafeEqual(x, y); };
const chave = () => createHash('sha256').update('cifra:' + env.segredo).digest();
export const cifra = (s: string) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', chave(), iv), d = Buffer.concat([c.update(s, 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url'); };
export const decifra = (s: string): string | null => { try { const b = Buffer.from(s, 'base64url'), d = createDecipheriv('aes-256-gcm', chave(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'); } catch { return null; } };

export type Config = { pix_desconto_bp: number; parcelas_max: number; frete_gratis_minimo: number; reserva_minutos: number; boleto_dias: number; disputa_dias: number; comissao_padrao_bp: number; MARKETPLACE_ABERTO: boolean; correios_direto: boolean; jadlog_direto: boolean; whatsapp: boolean; banner: { texto: string; ativo: boolean } };
export const config = async (t: T | postgres.Sql = sql) => Object.fromEntries((await t`select chave, valor from configuracao`).map(r => [r.chave, r.valor])) as Config;

export const enfileira = (t: T | postgres.Sql, tipo: string, dados: object, chaveUnica: string | null = null, em: Date = new Date()) =>
  t`insert into fila(tipo,dados,chave,executar_em) values(${tipo},${t.json(dados as never)},${chaveUnica},${em}) on conflict (chave) do nothing`;
export const email = (t: T | postgres.Sql, para: string, assunto: string, corpo: string) => enfileira(t, 'email', { para, assunto, corpo });
export const audita = (t: T | postgres.Sql, ator: string | null, acao: string, alvo: string, detalhe: object = {}, ip: string | null = null) =>
  t`insert into auditoria(ator_id,acao,alvo,detalhe,ip) values(${ator},${acao},${alvo},${t.json(detalhe as never)},${ip})`;
