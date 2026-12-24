import 'server-only';
import { Falha, sha, TESTE } from './base';
import type { Cobranca, PagamentoAdapter, SituacaoPg } from './provedores';
// Orders API do Checkout Transparente. O número do cartão nunca passa por aqui: só o token que o Mercado Pago cria no navegador.
const falso = process.env.MERCADOPAGO_URL_FALSA ?? '', URL_MP = TESTE && /^http:\/\/127\.0\.0\.1:\d+$/.test(falso) ? falso : 'https://api.mercadopago.com';
export const chavePublica = () => process.env.MERCADOPAGO_PUBLIC_KEY ?? '';
type R = { s: number; j: any };
async function mp(metodo: 'GET' | 'POST', caminho: string, corpo?: object, chave?: string): Promise<R> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN; if (!token) throw new Error('Falta MERCADOPAGO_ACCESS_TOKEN');
  const r = await fetch(URL_MP + caminho, { method: metodo, signal: AbortSignal.timeout(15000), redirect: 'error', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', ...(chave ? { 'x-idempotency-key': chave } : {}) }, body: corpo && JSON.stringify(corpo) });
  return { s: r.status, j: await r.json().catch(() => null) };
}
/** Só o código do erro: a resposta pode trazer dado do comprador e não vai para o log. */
const erro = (o: string, r: R) => new Error(`Mercado Pago recusou (${o}): HTTP ${r.s} ${String(r.j?.errors?.[0]?.code ?? r.j?.errorKey ?? r.j?.error ?? '').slice(0, 60)}`);
const id = (x: string) => { if (!/^ORD[A-Z0-9]{10,40}$/i.test(x)) throw new Error('id de cobrança estranho'); return x; };
const reais = (c: number) => (c / 100).toFixed(2), centavos = (s: unknown) => { const n = Math.round(Number(s) * 100); if (!Number.isSafeInteger(n) || n < 0) throw new Error('valor estranho no Mercado Pago'); return n; };
const ST: Record<string, SituacaoPg> = { created: 'pendente', processing: 'pendente', action_required: 'pendente', processed: 'aprovado', canceled: 'expirado', expired: 'expirado', failed: 'recusado', refunded: 'reembolsado', charged_back: 'chargeback' };
export function leOrdem(j: any): Cobranca {
  const status = ST[j?.status]; if (!status || !j.id) throw new Error('situação desconhecida no Mercado Pago: ' + String(j?.status).slice(0, 30));
  const g = j.transactions?.payments?.[0], m = g?.payment_method ?? {}, link = String(m.ticket_url ?? '');
  return { id: j.id, referencia: String(j.external_reference ?? ''), valor: centavos(j.total_amount), status: status === 'recusado' && j.status_detail === 'expired' ? 'expirado' : status, taxa: null, analise: j.status === 'processing', motivo: g?.status_detail ?? j.status_detail,
    mostrar: { ...(m.id === 'pix' && m.qr_code ? { pix: String(m.qr_code) } : {}), ...(/^https:\/\/www\.mercadopago\.com(\.br)?\//.test(link) ? { link } : {}), ...(m.digitable_line ? { linha: String(m.digitable_line).replace(/\D/g, '') } : {}) } };
}
async function achar(ref: string): Promise<Cobranca | null> {
  const fim = new Date(Date.now() + 6e4), q = new URLSearchParams({ begin_date: new Date(+fim - 29 * 864e5).toISOString(), end_date: fim.toISOString(), external_reference: ref });
  const r = await mp('GET', '/v1/orders?' + q); if (r.s !== 200) throw erro('buscar', r); const o = (r.j.data ?? []).find((x: any) => x.external_reference === ref && x.status !== 'failed'); return o ? mercadoPago.consultar(o.id) : null;
}
export const mercadoPago: PagamentoAdapter = {
  nome: 'mercadopago', cartaoNaTela: true,
  async criar(d) {
    const v = reais(d.valor), p = d.pagador, [nome, ...resto] = p.nome.trim().split(/\s+/), e = p.endereco;
    // No ambiente de teste, o nome APRO faz o Pix ser aprovado sozinho (regra do Mercado Pago).
    const payer = { email: p.email, first_name: TESTE && d.metodo === 'pix' ? 'APRO' : nome.slice(0, 60), last_name: (resto.join(' ') || nome).slice(0, 60), ...(p.documento ? { identification: { type: p.documento.length === 14 ? 'CNPJ' : 'CPF', number: p.documento } } : {}),
      ...(d.metodo === 'boleto' ? { address: { street_name: e.rua.slice(0, 100), street_number: e.numero.slice(0, 10), zip_code: e.cep, neighborhood: e.bairro.slice(0, 55), city: e.cidade.slice(0, 40), state: e.uf } } : {}) };
    if (d.metodo === 'cartao' && !d.cartao) throw new Error('cartão sem token');
    const pag = d.metodo === 'cartao' ? { payment_method: { id: d.cartao!.bandeira, type: d.cartao!.tipo, token: d.cartao!.token, installments: d.cartao!.parcelas } }
      : d.metodo === 'pix' ? { payment_method: { id: 'pix', type: 'bank_transfer' }, expiration_time: `PT${Math.min(43200, Math.max(30, d.minutos))}M` } : { payment_method: { id: 'boleto', type: 'ticket' }, expiration_time: `P${Math.max(1, Math.round(d.minutos / 1440))}D` };
    const r = await mp('POST', '/v1/orders', { type: 'online', processing_mode: 'automatic', external_reference: d.referencia, total_amount: v, payer, transactions: { payments: [{ amount: v, ...pag }] } }, d.metodo === 'cartao' ? sha(d.referencia + d.cartao!.token) : d.referencia);
    if (r.s === 409) { const ja = await achar(d.referencia); if (ja) return ja; throw erro('criar', r); }   // resposta anterior se perdeu
    if (r.s === 402) { const o = r.j?.data ?? r.j; return { id: String(o?.id ?? ''), referencia: d.referencia, valor: d.valor, status: 'recusado', taxa: null, motivo: o?.transactions?.payments?.[0]?.status_detail ?? '', mostrar: {} }; }
    if (r.s !== 201 && r.s !== 200) throw erro('criar', r);
    const c = leOrdem(r.j);
    // Token de produção tem o mesmo prefixo do de teste. O Pix de teste traz "/sandbox/" no link: sem isso, desfaz e para.
    if (TESTE && c.mostrar.pix && !/\/sandbox\//.test(c.mostrar.link ?? '')) { await mp('POST', `/v1/orders/${id(c.id)}/cancel`, undefined, 'trava:' + d.referencia); throw new Error('TRAVA: esta cobrança não veio do ambiente de teste. Confira se o Access Token é o de TESTE.'); }
    return c;
  },
  async consultar(x) { const r = await mp('GET', '/v1/orders/' + id(x)); if (r.s === 404) return null; if (r.s !== 200) throw erro('consultar', r); return leOrdem(r.j); },
  async reembolsar(x, valor, chave) {
    const antes = await this.consultar(x); if (!antes || antes.valor !== valor) throw new Error('reembolso não bate com a cobrança'); if (antes.status === 'reembolsado') return { id: 'rf:' + x };
    const r = await mp('POST', `/v1/orders/${id(x)}/refund`, undefined, chave); if (r.s !== 201 && r.s !== 200) throw erro('reembolsar', r); return { id: r.j?.transactions?.refunds?.[0]?.id ?? 'rf:' + x };
  },
  async cancelar(x) { const a = await this.consultar(x); if (!a || a.status !== 'pendente' || a.analise) return; const r = await mp('POST', `/v1/orders/${id(x)}/cancel`, undefined, 'cancela:' + x); if (r.s !== 200 && r.s !== 201) throw erro('cancelar', r); },
};
export const chaveAviso = () => process.env.MERCADOPAGO_WEBHOOK_SECRET ?? '';
/** Motivo da recusa, sem repetir ao comprador detalhe que ajude quem testa cartão roubado. */
export const recusaCartao = (m = '') => new Falha(({ bad_filled_card_data: 'Confira o número, a validade e o código do cartão.', invalid_installments: 'Este cartão não aceita essa quantidade de parcelas.', insufficient_amount: 'O cartão não tem limite para esta compra. Tente outro.', required_call_for_authorize: 'O banco pede sua autorização. Ligue para ele ou use outro cartão.' } as Record<string, string>)[m] ?? 'O cartão não foi aprovado. Tente outro cartão.');
