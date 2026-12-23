import 'server-only';
import { aleatorio, env, Falha, hmac, igual, sql, TESTE } from './base';
// ── Contratos. Os provedores reais entram na Fase 2 atrás destas mesmas interfaces. ──
export type Metodo = 'pix' | 'cartao' | 'boleto';
export type SituacaoPg = 'pendente' | 'aprovado' | 'recusado' | 'expirado' | 'reembolsado' | 'chargeback';
export interface PagamentoAdapter {
  nome: string;
  criar(d: { referencia: string; valor: number; metodo: Metodo }): Promise<{ id: string }>;
  consultar(id: string): Promise<{ referencia: string; valor: number; status: SituacaoPg; taxa: number } | null>;
  reembolsar(id: string, valor: number, chave: string): Promise<{ id: string }>;
}
export type Volume = { peso_g: number; altura: number; largura: number; comprimento: number; qtd: number };
export type Opcao = { id: string; adaptador: string; transportadora: string; servico: string; custo: number; prazo: number };
export interface FreteAdapter {
  nome: string;
  cotar(d: { de: string; para: string; volumes: Volume[] }): Promise<Opcao[]>;
  comprar(d: { referencia: string; opcao: Opcao }): Promise<{ id: string; rastreio: string }>;
}

const MP: Record<string, SituacaoPg> = { pending: 'pendente', approved: 'aprovado', rejected: 'recusado', cancelled: 'expirado', refunded: 'reembolsado', charged_back: 'chargeback' };
const pagamentoMock: PagamentoAdapter = {
  nome: 'mock',
  async criar(d) { const id = 'mp' + aleatorio(8); const [r] = await sql`insert into mock_pagamento(id,referencia,valor,metodo) values(${id},${d.referencia},${d.valor},${d.metodo}) on conflict(referencia) do update set valor=excluded.valor returning id`; return { id: r.id }; },
  async consultar(id) { const [r] = await sql`select * from mock_pagamento where id=${id}`; return r ? { referencia: r.referencia, valor: r.valor, status: MP[r.status], taxa: Math.round(r.valor * ({ pix: .0099, cartao: .0498, boleto: .0399 }[r.metodo as Metodo])) } : null; },
  async reembolsar(id, valor) { const r = await sql`update mock_pagamento set reembolsado=${valor},status='refunded' where id=${id} and valor>=${valor} returning id`; if (!r.length) throw new Error('reembolso recusado pelo simulador'); return { id: 'rf' + id }; },
};
const freteMock: FreteAdapter = {
  nome: 'mock',
  async cotar({ de, para, volumes }) {
    const kg = volumes.reduce((s, v) => s + Math.max(v.peso_g / 1000, v.altura * v.largura * v.comprimento / 6000) * v.qtd, 0), z = Math.min(8, Math.abs(+de[0] - +para[0])), b = 1490 + z * 170 + Math.ceil(kg) * 230;
    const maior = Math.max(...volumes.flatMap(v => [v.altura, v.largura, v.comprimento])), correios = kg <= 30 && maior <= 100;
    return [
      ...(correios ? [{ id: 'correios-pac', adaptador: 'mock', transportadora: 'Correios', servico: 'PAC', custo: b, prazo: 5 + z }, { id: 'correios-sedex', adaptador: 'mock', transportadora: 'Correios', servico: 'SEDEX', custo: Math.round(b * 1.8), prazo: 1 + Math.ceil(z / 3) }] : []),
      ...(kg <= 200 ? [{ id: 'jadlog-package', adaptador: 'mock', transportadora: 'Jadlog', servico: '.Package', custo: Math.round(b * 1.1), prazo: 4 + z }] : []),
    ].sort((a, c) => a.custo - c.custo);
  },
  async comprar({ referencia }) { const id = 'me' + aleatorio(8), [r] = await sql`insert into mock_envio(id,referencia,rastreio) values(${id},${referencia},${'TE' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0') + 'BR'}) on conflict(referencia) do update set referencia=excluded.referencia returning id,rastreio`; return { id: r.id, rastreio: r.rastreio }; },
};
const so = <A>(a: A): A => { if (!TESTE) throw new Error('Provedor real ainda não ligado (Fase 2)'); return a; };
export const pagamento = () => so(pagamentoMock);
export const frete = () => so(freteMock);

// Assinatura no formato do Mercado Pago: "ts=...,v1=HMAC(id:..;request-id:..;ts:..;)"
export const assina = (id: string, req: string, ts: number) => `ts=${ts},v1=${hmac(`id:${id.toLowerCase()};request-id:${req};ts:${ts};`, env.webhook)}`;
export function confereAssinatura(h: Headers, id: string): string | null {
  const m = /^ts=(\d{10,13}),v1=([a-f0-9]{64})$/.exec(h.get('x-signature') ?? ''), req = h.get('x-request-id') ?? '';
  if (!m) return 'sem assinatura'; const ts = +m[1];
  if (!igual(assina(id, req, ts), m[0])) return 'assinatura errada';
  return Math.abs(Date.now() - (ts < 1e12 ? ts * 1000 : ts)) > 3e5 ? 'data velha' : null;
}
/** Só no modo de teste: faz o papel do provedor avisando o site pela internet. */
export async function avisaMock(rota: 'pagamento' | 'frete', id: string, corpo: object = {}) {
  if (!TESTE) throw new Falha('Não encontrado.'); const req = aleatorio(8), ts = Date.now();
  const r = await fetch(`${process.env.URL_INTERNA ?? env.url}/api/webhooks/${rota}?data.id=${id}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-request-id': req, 'x-signature': assina(id, req, ts) }, body: JSON.stringify({ id: req, data: { id }, ...corpo }) });
  if (!r.ok) throw new Error('webhook recusado ' + r.status);
}
