import 'server-only';
import { createHmac } from 'node:crypto';
import { cifra, decifra, env, Falha, igual, sql, TESTE } from './base';
import type { FreteAdapter, Opcao, Parte, Remessa } from './provedores';
// Preso ao sandbox. O endereço de produção só entra na Fase 3, por ordem do SC.
const falso = process.env.MELHORENVIO_URL_FALSA ?? '', URL_ME = TESTE && /^http:\/\/127\.0\.0\.1:\d+$/.test(falso) ? falso : 'https://sandbox.melhorenvio.com.br';
const agente = () => `A Garagem do Paulao (${process.env.MELHORENVIO_CONTATO || 'contato a definir'})`;
const ESCOPOS = 'cart-read cart-write orders-read shipping-calculate shipping-checkout shipping-generate shipping-print shipping-tracking';
const volta = () => env.url + '/painel/melhor-envio/retorno';
export const usaApp = () => !process.env.MELHORENVIO_TOKEN;
export const urlAutorizar = (state: string) => `${URL_ME}/oauth/authorize?` + new URLSearchParams({ client_id: process.env.MELHORENVIO_CLIENT_ID ?? '', redirect_uri: volta(), response_type: 'code', state, scope: ESCOPOS });
async function pedeToken(corpo: object) {
  const r = await fetch(URL_ME + '/oauth/token', { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { accept: 'application/json', 'content-type': 'application/json', 'user-agent': agente() }, body: JSON.stringify({ client_id: Number(process.env.MELHORENVIO_CLIENT_ID), client_secret: process.env.MELHORENVIO_CLIENT_SECRET, ...corpo }) });
  const j = await r.json().catch(() => null); if (!r.ok || !j?.access_token || !j.refresh_token || !(j.expires_in > 0)) throw new Error('Melhor Envio não deu o acesso: HTTP ' + r.status); return j as { access_token: string; refresh_token: string; expires_in: number };
}
export async function conecta(seller: string, code: string) {
  const j = await pedeToken({ grant_type: 'authorization_code', redirect_uri: volta(), code });
  await sql`insert into seller_credencial(seller_id,provedor,token_cifrado,renovar_cifrado,expira_em) values(${seller},'melhorenvio',${cifra(j.access_token)},${cifra(j.refresh_token)},now()+${j.expires_in}*interval '1 second') on conflict(seller_id,provedor) do update set token_cifrado=excluded.token_cifrado,renovar_cifrado=excluded.renovar_cifrado,expira_em=excluded.expira_em`;
}
/** O acesso vale 30 dias. Renova 5 dias antes; um processo por vez, porque a chave de renovação troca a cada uso. */
async function token(): Promise<string> {
  if (process.env.MELHORENVIO_TOKEN) return process.env.MELHORENVIO_TOKEN;
  const [c] = await sql`select token_cifrado t,expira_em<now()+interval '5 days' velho from seller_credencial where provedor='melhorenvio' limit 1`; if (!c) throw new Falha('Conecte o Melhor Envio em Painel, Loja.');
  if (!c.velho) return abre(c.t);
  return await sql.begin(async t => {
    const [d] = await t`select *,expira_em<now()+interval '5 days' velho,expira_em<now() morto from seller_credencial where provedor='melhorenvio' limit 1 for update`; if (!d.velho) return abre(d.token_cifrado);
    try { const j = await pedeToken({ grant_type: 'refresh_token', refresh_token: abre(d.renovar_cifrado) }); await t`update seller_credencial set token_cifrado=${cifra(j.access_token)},renovar_cifrado=${cifra(j.refresh_token)},expira_em=now()+${j.expires_in}*interval '1 second' where seller_id=${d.seller_id} and provedor='melhorenvio'`; return j.access_token; }
    catch (e) { if (d.morto) throw new Falha('O acesso ao Melhor Envio venceu. Conecte de novo em Painel, Loja.'); console.error('renovação do Melhor Envio', e instanceof Error ? e.message : ''); return abre(d.token_cifrado); }
  }) as string;
}
const abre = (c: string) => { const x = decifra(c); if (!x) throw new Falha('Conecte o Melhor Envio de novo em Painel, Loja.'); return x; };
async function me(metodo: 'GET' | 'POST', caminho: string, corpo?: object): Promise<{ s: number; j: any }> {
  const r = await fetch(URL_ME + '/api/v2/me' + caminho, { method: metodo, redirect: 'error', signal: AbortSignal.timeout(20000), headers: { accept: 'application/json', 'content-type': 'application/json', authorization: 'Bearer ' + await token(), 'user-agent': agente() }, body: corpo && JSON.stringify(corpo) });
  return { s: r.status, j: await r.json().catch(() => null) };
}
const bom = (r: { s: number }) => r.s >= 200 && r.s < 300;
/** Mensagens de validação do Melhor Envio, que o vendedor precisa ler para corrigir. */
const queixa = (j: any): string => { const l: string[] = [], anda = (x: any) => { if (typeof x === 'string') l.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(anda); }; anda(j?.errors ?? j?.error ?? j?.message); return l.join(' ').slice(0, 300) || 'sem detalhe'; };
const centavos = (x: unknown) => { const n = Math.round(Number(x) * 100); if (!Number.isSafeInteger(n) || n < 0) throw new Error('preço de frete estranho'); return n; };
const UUID = /^[0-9a-f-]{36}$/i, uid = (x: string) => { if (!UUID.test(x)) throw new Error('id de etiqueta estranho'); return x; };
const guarda = new Map<string, { ate: number; o: Opcao[] }>();
const parte = (p: Parte) => ({ name: p.nome, phone: p.telefone, email: p.email, ...(p.documento.length === 14 ? { company_document: p.documento } : { document: p.documento }), ...(p.ie ? { state_register: p.ie } : {}), address: p.rua, number: p.numero, complement: p.complemento || undefined, district: p.bairro, city: p.cidade, state_abbr: p.uf, country_id: 'BR', postal_code: p.cep });
// O GET devolve hora sem fuso. Lida como Brasília: na dúvida, o prazo de 7 dias do comprador sobra, nunca falta.
const hora = (s: string) => new Date(Math.min(Date.now(), +new Date(/[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : s.replace(' ', 'T') + '-03:00'))).toISOString();
const PROBLEMA: Record<string, string> = { canceled: 'A etiqueta foi cancelada', cancelled: 'A etiqueta foi cancelada', undelivered: 'A entrega não foi feita', suspended: 'O envio foi suspenso', paused: 'A entrega está parada e pede uma ação do destinatário', expired: 'A etiqueta venceu' };

export const melhorEnvio: FreteAdapter = {
  nome: 'melhorenvio',
  async cotar({ de, para, volumes }) {
    const k = JSON.stringify([de, para, volumes]), g = guarda.get(k); if (g && g.ate > Date.now()) return g.o;
    const r = await me('POST', '/shipment/calculate', { from: { postal_code: de }, to: { postal_code: para }, products: volumes.map(v => ({ id: v.id, width: v.largura, height: v.altura, length: v.comprimento, weight: v.peso_g / 1000, insurance_value: v.valor / 100, quantity: v.qtd })), options: { receipt: false, own_hand: false } });
    if (!bom(r) || !Array.isArray(r.j)) throw new Error('cotação recusada: HTTP ' + r.s);
    // Correios (e o serviço 27) só aceitam um pacote por etiqueta: opção com mais pacotes fica fora.
    const o = r.j.filter((x: any) => !x.error && x.price != null && ['Correios', 'Jadlog'].includes(x.company?.name) && x.packages?.length > 0 && (x.packages.length === 1 || (x.company.name === 'Jadlog' && x.id !== 27)))
      .map((x: any): Opcao => ({ id: 'me-' + Number(x.id), adaptador: 'melhorenvio', transportadora: x.company.name, servico: String(x.name).replace(/^\./, '').slice(0, 40), custo: centavos(x.custom_price ?? x.price), prazo: Number(x.custom_delivery_time ?? x.delivery_time) || 0, pacotes: x.packages.map((p: any) => ({ altura: +p.dimensions.height, largura: +p.dimensions.width, comprimento: +p.dimensions.length, kg: +p.weight })) })).sort((a: Opcao, b: Opcao) => a.custo - b.custo);
    if (guarda.size > 500) guarda.clear(); guarda.set(k, { ate: Date.now() + 6e5, o }); return o;
  },
  /** Carrinho, pagamento, geração. Cada passo fica gravado antes do próximo: repetir nunca compra duas etiquetas. */
  async comprar(d) {
    if (d.volta) corpoVolta(d);   // o que é impossível nem chega a abrir compra
    await sql`insert into compra_frete(referencia) values(${d.referencia}) on conflict do nothing`;
    const [c] = await sql`update compra_frete set travado_ate=now()+interval '2 minutes' where referencia=${d.referencia} and (travado_ate is null or travado_ate<now()) returning *`; if (!c) throw new Falha('Esta etiqueta já está sendo comprada. Espere um minuto e atualize a página.');
    try {
      let { provedor_id: id, etapa } = c;
      if (etapa === 'nova') { const r = await me('POST', d.volta ? '/cart/reverse' : '/cart', d.volta ? corpoVolta(d) : corpoIda(d)); if (!bom(r) || !r.j?.id) throw new Falha('O Melhor Envio recusou os dados: ' + queixa(r.j)); id = uid(r.j.id); etapa = 'carrinho'; await sql`update compra_frete set provedor_id=${id},etapa='carrinho',custo=${centavos(r.j.price)} where referencia=${d.referencia}`; }
      if (etapa === 'carrinho') { const r = await me('POST', '/shipment/checkout', { orders: [id] }), m = queixa(r.j); if (!bom(r) && !/já foram pagas/i.test(m)) throw new Falha('O Melhor Envio não liberou a etiqueta: ' + m); if (bom(r) && r.j?.purchase?.status && r.j.purchase.status !== 'paid') throw new Falha('O pagamento da etiqueta está pendente no Melhor Envio. Confira o saldo e tente de novo.'); etapa = 'paga'; await sql`update compra_frete set etapa='paga' where referencia=${d.referencia}`; }
      if (etapa === 'paga') { const r = await me('POST', '/shipment/generate', { orders: [id] }); if (!bom(r) || r.j?.[id]?.status !== true) { const v = await me('GET', '/orders/' + id); if (!v.j?.generated_at) throw new Falha('A etiqueta foi paga, mas ainda não foi gerada: ' + queixa(bom(r) ? { message: r.j?.[id]?.message } : r.j) + ' Tente de novo; não será cobrada outra.'); } await sql`update compra_frete set etapa='gerada' where referencia=${d.referencia}`; }
      const [f] = await sql`select custo from compra_frete where referencia=${d.referencia}`, v = await me('GET', '/orders/' + id); if (!bom(v)) throw new Error('etiqueta gerada, mas a consulta falhou: HTTP ' + v.s);
      return { id, rastreio: rastro(v.j), custo: f.custo };
    } finally { await sql`update compra_frete set travado_ate=null where referencia=${d.referencia}`; }
  },
  async consultar(id) {
    const r = await me('GET', '/orders/' + uid(id)); if (!bom(r) || !r.j?.status) throw new Error('etiqueta: HTTP ' + r.s); const o = r.j, s = String(o.status);
    return { rastreio: rastro(o), eventos: [...(o.posted_at ? [{ codigo: 'postado', em: hora(o.posted_at) }] : []), ...(o.delivered_at ? [{ codigo: 'entregue', em: hora(o.delivered_at) }] : [])], problema: PROBLEMA[s] ? { codigo: 'problema_' + s, texto: PROBLEMA[s] } : null };
  },
  async imprimir(id) { const r = await me('POST', '/shipment/print', { mode: 'private', orders: [uid(id)] }), u = String(r.j?.url ?? ''); if (!bom(r) || !u.startsWith(URL_ME + '/')) throw new Falha('O Melhor Envio não abriu a etiqueta. Tente de novo em instantes.'); return u; },
};
/** O código da transportadora pode demorar um dia útil; até lá vale o protocolo do Melhor Envio. */
const rastro = (o: any) => String(o.reverse && o.authorization_code || o.tracking || o.self_tracking || o.protocol || '').slice(0, 60);
const corpoIda = (d: Remessa) => ({ service: +d.opcao.id.slice(3), from: parte(d.remetente), to: parte(d.destinatario), products: d.itens.map(i => ({ name: i.titulo, quantity: String(i.qtd), unitary_value: (i.preco / 100).toFixed(2) })), volumes: d.opcao.pacotes!.map(p => ({ height: p.altura, width: p.largura, length: p.comprimento, weight: p.kg })),
  options: { insurance_value: seguro(d), receipt: false, own_hand: false, reverse: false, non_commercial: d.documento.tipo !== 'nfe', ...(d.documento.tipo === 'nfe' ? { invoice: { key: d.documento.chave } } : { dce: { key: d.documento.chave } }), platform: 'A Garagem do Paulao', tags: [{ tag: String(d.numero), url: `${env.url}/painel/pedidos/${d.numero}` }] } });
// Logística reversa é só dos Correios: PAC (1) ou SEDEX (2), um pacote.
const corpoVolta = (d: Remessa) => { const p = d.opcao.pacotes![0]; if (d.opcao.pacotes!.length > 1) throw new Falha('os Correios só aceitam devolução em um pacote e este pedido tem mais.'); return { service: d.opcao.id === 'me-2' ? 2 : 1, new_sender_mail: d.destinatario.email, new_sender_phone: d.destinatario.telefone, insurance_value: seguro(d), order_id: d.volta, package: { height: p.altura, width: p.largura, length: p.comprimento, weight: p.kg }, options: { own_hand: false, receipt: false } }; };
const seguro = (d: Remessa) => d.itens.reduce((s, i) => s + i.preco * i.qtd, 0) / 100;
/** X-ME-Signature: HMAC-SHA256 do corpo, em base64, com o secret do aplicativo. */
export const assinaME = (corpo: string, chave: string) => createHmac('sha256', chave).update(corpo).digest('base64');
export const confereME = (corpo: string, ass: string | null) => { const s = process.env.MELHORENVIO_CLIENT_SECRET ?? ''; return !!s && !!ass && igual(assinaME(corpo, s), ass); };
