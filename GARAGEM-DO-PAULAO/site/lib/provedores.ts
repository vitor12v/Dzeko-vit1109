import 'server-only';
import { aleatorio, env, Falha, hmac, igual, sql, TESTE } from './base';
import { chaveAviso, mercadoPago } from './mercadopago';
import { melhorEnvio } from './melhorenvio';
// ── Contratos: o simulador e os provedores de verdade ficam atrás das mesmas interfaces. ──
export type Metodo = 'pix' | 'cartao' | 'boleto';
export type SituacaoPg = 'pendente' | 'aprovado' | 'recusado' | 'expirado' | 'reembolsado' | 'chargeback';
export interface PagamentoAdapter {
  nome: string;
  /** O cartão é digitado no formulário do provedor, na nossa página: a cobrança só nasce com o token. */
  cartaoNaTela?: boolean;
  criar(d: { referencia: string; valor: number; metodo: Metodo; minutos: number; pagador: Pagador; cartao?: { token: string; bandeira: string; tipo: string; parcelas: number } }): Promise<Cobranca>;
  consultar(id: string): Promise<Cobranca | null>;
  reembolsar(id: string, valor: number, chave: string): Promise<{ id: string }>;
  cancelar?(id: string): Promise<void>;
}
export type Endereco = { rua: string; numero: string; complemento?: string; bairro: string; cidade: string; uf: string; cep: string };
export type Pagador = { nome: string; email: string; documento: string; endereco: Endereco };
/** taxa null = o provedor não informou. */
export type Cobranca = { id: string; referencia: string; valor: number; status: SituacaoPg; taxa: number | null; analise?: boolean; motivo?: string; mostrar: { pix?: string; link?: string; linha?: string } };
export type Volume = { id: string; valor: number;  peso_g: number; altura: number; largura: number; comprimento: number; qtd: number };
export type Opcao = { id: string; adaptador: string; transportadora: string; servico: string; custo: number; prazo: number; pacotes?: { altura: number; largura: number; comprimento: number; kg: number }[] };
export type Parte = Endereco & { nome: string; email: string; telefone: string; documento: string; ie?: string };
/** volta = id do envio original, quando é devolução. */
export type Remessa = { referencia: string; numero: number; opcao: Opcao; remetente: Parte; destinatario: Parte; itens: { titulo: string; preco: number; qtd: number }[]; documento: { tipo: string; chave: string }; volta?: string };
export interface FreteAdapter {
  nome: string;
  cotar(d: { de: string; para: string; volumes: Volume[] }): Promise<Opcao[]>;
  comprar(d: Remessa): Promise<{ id: string; rastreio: string; custo?: number }>;
  consultar?(id: string): Promise<{ rastreio: string; eventos: { codigo: string; em: string }[]; problema: { codigo: string; texto: string } | null }>;
  imprimir?(id: string): Promise<string>;
}

const MP: Record<string, SituacaoPg> = { pending: 'pendente', approved: 'aprovado', rejected: 'recusado', cancelled: 'expirado', refunded: 'reembolsado', charged_back: 'chargeback' };
const pagamentoMock: PagamentoAdapter = {
  nome: 'mock',
  async criar(d) { const id = 'mp' + aleatorio(8); const [r] = await sql`insert into mock_pagamento(id,referencia,valor,metodo) values(${id},${d.referencia},${d.valor},${d.metodo}) on conflict(referencia) do update set valor=excluded.valor returning id`; return { id: r.id, referencia: d.referencia, valor: d.valor, status: 'pendente', taxa: null, mostrar: {} }; },
  async consultar(id) { const [r] = await sql`select * from mock_pagamento where id=${id}`; return r ? { id, mostrar: {}, referencia: r.referencia, valor: r.valor, status: MP[r.status], taxa: Math.round(r.valor * ({ pix: .0099, cartao: .0498, boleto: .0399 }[r.metodo as Metodo])) } : null; },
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
// PAGAMENTO=mercadopago e FRETE=melhorenvio ligam o ambiente de TESTE deles. Fora do localhost nada liga antes da Fase 3.
const so = <A extends { nome: string }>(l: A[], n: string): A => { if (!TESTE) throw new Error('Pagamento e frete só ligam em produção na Fase 3'); const a = l.find(x => x.nome === n); if (!a) throw new Error('Provedor desconhecido: ' + n); return a; };
/** Sem nome: o provedor ligado agora. Com nome: o que criou aquela cobrança ou etiqueta, mesmo que depois tenha mudado. */
export const pagamento = (nome = process.env.PAGAMENTO || 'mock') => so([pagamentoMock, mercadoPago], nome);
export const frete = (nome = process.env.FRETE || 'mock') => so([freteMock, melhorEnvio], nome);

// Assinatura no formato do Mercado Pago: "ts=...,v1=HMAC(id:..;request-id:..;ts:..;)"
export const assina = (id: string, req: string, ts: number, chave = env.webhook) => `ts=${ts},v1=${hmac(`id:${id.toLowerCase()};request-id:${req};ts:${ts};`, chave)}`;
export const chaveDoMP = chaveAviso;
export function confereAssinatura(h: Headers, id: string, chave = env.webhook): string | null {
  if (!chave) return 'sem chave configurada';
  const m = /^ts=(\d{10,13}),v1=([a-f0-9]{64})$/.exec(h.get('x-signature') ?? ''), req = h.get('x-request-id') ?? '';
  if (!m) return 'sem assinatura'; const ts = +m[1];
  if (!igual(assina(id, req, ts, chave), m[0])) return 'assinatura errada';
  return Math.abs(Date.now() - (ts < 1e12 ? ts * 1000 : ts)) > 3e5 ? 'data velha' : null;
}
/** Só no modo de teste: faz o papel do provedor avisando o site pela internet. */
export async function avisaMock(rota: 'pagamento' | 'frete', id: string, corpo: object = {}) {
  if (!TESTE) throw new Falha('Não encontrado.'); const req = aleatorio(8), ts = Date.now();
  const r = await fetch(`${process.env.URL_INTERNA ?? env.url}/api/webhooks/${rota}?data.id=${id}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-request-id': req, 'x-signature': assina(id, req, ts) }, body: JSON.stringify({ id: req, data: { id }, ...corpo }) });
  if (!r.ok) throw new Error('webhook recusado ' + r.status);
}
