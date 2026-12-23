import 'server-only';
import { audita, config, email, enfileira, env, Falha, igual, reais, sql, tx, type T } from './base';
import { carrega, linhas, type Item } from './carrinho';
import type { Usuario } from './conta';
import { calcula, type Cupom } from './preco';
import { randomInt } from 'node:crypto';
import { apaga, gravaImagem } from './midia';
import { frete, pagamento, type Metodo, type Opcao } from './provedores';

export const STATUS: Record<string, string> = { aguardando_pagamento: 'Aguardando pagamento', pago: 'Pago', preparando: 'Preparando', postado: 'Postado', em_transito: 'Em trânsito', entregue: 'Entregue', cancelado: 'Cancelado', devolucao: 'Em devolução', devolvido: 'Devolvido' };
export const METODO: Record<string, string> = { pix: 'Pix', cartao: 'Cartão', boleto: 'Boleto' };
type Ped = { id: string; numero: number; status: string; comprador_id: string; seller_id: string; total: number; entrega: Opcao & { cobrado: number }; entregue_em: Date | null; reserva_ate: Date };
const NAO = () => new Falha('Pedido não encontrado.');
const link = (n: number, painel = false) => `${env.url}/${painel ? 'painel/pedidos' : 'pedidos'}/${n}`;
const muda = (t: T, id: string, para: string) => t`update pedido set status=${para} where id=${id}`;
const trava = async (t: T, filtro: { numero: number; comprador?: string; seller?: string | null } | { id: string }) => {
  const [p] = 'id' in filtro ? await t<Ped[]>`select * from pedido where id=${filtro.id} for update`
    : filtro.comprador ? await t<Ped[]>`select * from pedido where numero=${filtro.numero} and comprador_id=${filtro.comprador} for update`
    : filtro.seller ? await t<Ped[]>`select * from pedido where numero=${filtro.numero} and seller_id=${filtro.seller} for update`
    : await t<Ped[]>`select * from pedido where numero=${filtro.numero} for update`;
  if (!p) throw NAO(); return p;
};
const avisa = async (t: T, p: Ped, quem: 'comprador' | 'vendedor', assunto: string, corpo: string) => {
  const [u] = quem === 'comprador' ? await t`select email from usuario where id=${p.comprador_id}` : await t`select u.email from seller s join usuario u on u.id=s.usuario_id where s.id=${p.seller_id}`;
  if (u) await email(t, u.email, `Pedido ${p.numero}: ${assunto}`, `${corpo}\n\n${link(p.numero, quem === 'vendedor')}`);
};

// ── Cotação e criação ──
export const volumes = (i: Item[]) => i.map(x => ({ peso_g: x.peso_g, altura: x.altura, largura: x.largura, comprimento: x.comprimento, qtd: x.q }));
export type Entrega = Opcao & { cobrado: number };
export async function cotar(itens: Item[], cep: string): Promise<Entrega[]> {
  if (!itens.length) return [];
  const cfg = await config(), sub = itens.reduce((s, i) => s + i.preco * i.q, 0), o = await frete().cotar({ de: itens[0].cep_origem, para: cep, volumes: volumes(itens) });
  const gratis = itens.every(i => i.frete_gratis) || (cfg.frete_gratis_minimo > 0 && sub >= cfg.frete_gratis_minimo);
  const [s] = await sql`select configuracao c from seller where id=${itens[0].seller_id}`;
  return [...o.map((x, k) => ({ ...x, cobrado: gratis && k === 0 ? 0 : x.custo })), ...(s?.c.retirada ? [{ id: 'retirada', adaptador: 'retirada', transportadora: 'Retirar', servico: 'no local', custo: 0, prazo: 1, cobrado: 0 }] : [])];
}
export const semBoleto = (i: Item[]) => i.some(x => x.disponivel - x.q < 1);   // boleto não prende a última unidade
export async function achaCupom(t: T | typeof sql, codigo: string, uid: string, sub: number, trava = false) {
  const [c] = trava ? await t`select * from cupom where codigo=${codigo.toUpperCase()} for update` : await t`select * from cupom where codigo=${codigo.toUpperCase()}`;
  const agora = Date.now();
  if (!c || +c.inicia_em > agora || +c.termina_em < agora) throw new Falha('Cupom inválido ou vencido.');
  if (c.usos >= c.usos_max) throw new Falha('Este cupom já se esgotou.');
  const [n] = await t`select count(*)::int n from cupom_uso where cupom_id=${c.id} and usuario_id=${uid}`;
  if (n.n >= c.usos_por_pessoa) throw new Falha('Você já usou este cupom.');
  if (sub < c.pedido_minimo) throw new Falha(`Este cupom vale para compras a partir de ${reais(c.pedido_minimo)}.`);
  return c as unknown as Cupom & { id: string };
}
export async function criarPedido(u: Usuario, d: { endereco: string; frete: string; metodo: Metodo; parcelas: number; cupom: string; chave: string; total_visto: number }): Promise<number> {
  if (!u.verificado) throw new Falha('Confirme seu e-mail antes de comprar.');
  const [ja] = await sql`select numero from pedido where comprador_id=${u.id} and chave_idempotencia=${d.chave}`; if (ja) return ja.numero;
  const ls = await linhas(u), foto = await carrega(sql, ls); if (!foto.length) throw new Falha('Seu carrinho está vazio.');
  const [e] = await sql`select destinatario,cep,rua,numero,complemento,bairro,cidade,uf from endereco where id=${d.endereco} and usuario_id=${u.id}`; if (!e) throw new Falha('Escolha um endereço.');
  const op = (await cotar(foto, e.cep)).find(o => o.id === d.frete); if (!op) throw new Falha('Escolha a entrega de novo.');
  const cfg = await config(); if (d.parcelas > (d.metodo === 'cartao' ? cfg.parcelas_max : 1)) throw new Falha('Número de parcelas inválido.');
  const r = await tx('comprador', async t => {
    await t`select 1 from usuario where id=${u.id} for update`;   // um fechamento por vez por pessoa
    const [dup] = await t`select numero from pedido where comprador_id=${u.id} and chave_idempotencia=${d.chave}`; if (dup) return { numero: dup.numero as number, id: null };
    const it = await carrega(t, ls, true), [ainda] = await t`select count(*)::int n from carrinho_item where usuario_id=${u.id}`;
    if (ainda.n !== ls.length || it.length !== ls.length) throw new Falha('Seu carrinho mudou. Confira e tente de novo.');
    for (const i of it) { if (!i.ativo) throw new Falha(`“${i.titulo}” saiu da loja.`); if (i.disponivel < i.q) throw new Falha(`“${i.titulo}” não tem mais ${i.q} em estoque.`); }
    if (new Set(it.map(i => i.seller_id)).size > 1) throw new Falha('Compre de um vendedor por vez.');
    if (it[0].seller_id === u.seller_id) throw new Falha('Você não pode comprar da própria loja.');
    if (d.metodo === 'boleto' && semBoleto(it)) throw new Falha('Última unidade: escolha Pix ou cartão.');
    const sub = it.reduce((s, i) => s + i.preco * i.q, 0), cup = d.cupom ? await achaCupom(t, d.cupom, u.id, sub, true) : null;
    const p = calcula(it.map(i => ({ preco: i.preco, qtd: i.q })), cup, d.metodo === 'pix' ? cfg.pix_desconto_bp : 0, op.cobrado);
    if (p.total !== d.total_visto) throw new Falha(`O valor mudou para ${reais(p.total)}. Confira o resumo e confirme de novo.`);
    const ate = new Date(Date.now() + (d.metodo === 'boleto' ? cfg.boleto_dias * 1440 : cfg.reserva_minutos) * 60000);
    const [ped] = await t`insert into pedido(comprador_id,seller_id,chave_idempotencia,subtotal,desconto,desconto_pix,frete,total,endereco,entrega,reserva_ate)
      values(${u.id},${it[0].seller_id},${d.chave},${p.subtotal},${p.desconto},${p.pix},${p.frete},${p.total},${t.json(e as never)},${t.json(op as never)},${ate}) returning id,numero`;
    for (const i of it) {
      await t`insert into pedido_item(pedido_id,variacao_id,titulo,preco,quantidade) values(${ped.id},${i.v},${i.titulo + (i.variacao ? `, ${i.variacao}` : '')},${i.preco},${i.q})`;
      await t`update variacao set reservado=reservado+${i.q} where id=${i.v}`;
    }
    if (cup) { await t`update cupom set usos=usos+1 where id=${cup.id}`; await t`insert into cupom_uso values(${cup.id},${ped.id},${u.id})`; }
    await t`insert into pedido_evento(pedido_id,para) values(${ped.id},'aguardando_pagamento')`;
    await t`insert into pagamento(pedido_id,provedor,metodo,parcelas,valor) values(${ped.id},${pagamento().nome},${d.metodo},${d.parcelas},${p.total})`;
    await t`delete from carrinho_item where usuario_id=${u.id}`;
    return { numero: ped.numero as number, id: ped.id as string };
  });
  if (r.id) await enfileira(sql, 'cobranca', { pedido: r.id }, 'cobranca:' + r.id).then(() => cobrar(r.id!)).catch(e => console.error('cobrança fica para a fila', e instanceof Error ? e.message : ''));
  return r.numero;
}
/** Cria a cobrança no provedor. Pode repetir: a referência é o id do pedido. */
export async function cobrar(id: string) {
  const [g] = await sql`select g.id,g.valor,g.metodo from pagamento g join pedido p on p.id=g.pedido_id where p.id=${id} and p.status='aguardando_pagamento' and g.provedor_id is null`; if (!g) return;
  const c = await pagamento().criar({ referencia: id, valor: g.valor, metodo: g.metodo as Metodo }); await sql`update pagamento set provedor_id=${c.id} where id=${g.id} and provedor_id is null`;
}

// ── Pagamento: o status só muda depois de perguntar ao provedor ──
export async function sincronizaPagamento(pid: string) {
  const r = await pagamento().consultar(pid); if (!r) throw new Error('pagamento desconhecido no provedor');
  await tx('pagamento:' + pagamento().nome, async t => {
    const [g0] = await t`select pedido_id from pagamento where provedor=${pagamento().nome} and provedor_id=${pid}`; if (!g0) throw new Error('pagamento ainda não gravado');
    const p = await trava(t, { id: g0.pedido_id }), [g] = await t`select * from pagamento where provedor=${pagamento().nome} and provedor_id=${pid} for update`;
    if (r.referencia !== p.id || r.valor !== g.valor || g.valor !== p.total) { await audita(t, null, 'pagamento divergente', 'pedido:' + p.numero, { esperado: g.valor, veio: r.valor }); return; }
    if (r.status === 'aprovado' && !['aprovado', 'reembolsado', 'chargeback'].includes(g.status)) {
      await t`update pagamento set status='aprovado',taxa=${r.taxa},liberacao_em=current_date+${g.metodo === 'cartao' ? 14 : 0}::int where id=${g.id}`;
      await lanca(t, p, 'venda', r.valor, g.id); if (r.taxa) await lanca(t, p, 'taxa_pagamento', -r.taxa, g.id);
      if (p.status === 'aguardando_pagamento') {
        await t`update variacao v set estoque=estoque-i.quantidade,reservado=reservado-i.quantidade from pedido_item i where i.pedido_id=${p.id} and v.id=i.variacao_id`;
        await muda(t, p.id, 'pago'); await avisa(t, p, 'vendedor', 'venda nova', `Você vendeu ${reais(p.total)}. Separe e poste.`); await avisa(t, p, 'comprador', 'pagamento aprovado', 'Recebemos seu pagamento. Agora é com a gente.');
      } else await reembolsa(t, p, 'pago depois do cancelamento');   // Pix que caiu tarde volta sozinho
    } else if (['recusado', 'expirado'].includes(r.status) && g.status === 'pendente') {
      await t`update pagamento set status=${r.status} where id=${g.id}`; if (p.status === 'aguardando_pagamento') await solta(t, p, r.status === 'recusado' ? 'o pagamento foi recusado' : 'o prazo de pagamento acabou');
    } else if (r.status === 'chargeback' && g.status === 'aprovado') {
      await t`update pagamento set status='chargeback' where id=${g.id}`; await lanca(t, p, 'chargeback', -g.valor, g.id); await audita(t, null, 'chargeback', 'pedido:' + p.numero, { valor: g.valor });
      if (['pago', 'preparando'].includes(p.status)) { await devolveEstoque(t, p); await muda(t, p.id, 'cancelado'); await t`update disputa set status='encerrada',decisao='pagamento contestado no banco' where pedido_id=${p.id} and status<>'encerrada'`; }
      await avisa(t, p, 'vendedor', 'contestação no cartão', `O banco contestou ${reais(g.valor)}. Se ainda não postou, não poste.`);
    }
  });
}
const lanca = (t: T, p: Ped, tipo: string, valor: number, ref: string) => t`insert into lancamento(seller_id,pedido_id,tipo,valor,referencia) values(${p.seller_id},${p.id},${tipo},${valor},${ref}) on conflict do nothing`;
const devolveEstoque = (t: T, p: Ped) => t`update variacao v set estoque=estoque+i.quantidade from pedido_item i where i.pedido_id=${p.id} and v.id=i.variacao_id`;
/** Pedido que não foi pago: libera estoque e cupom. */
async function solta(t: T, p: Ped, motivo: string) {
  await t`update variacao v set reservado=reservado-i.quantidade from pedido_item i where i.pedido_id=${p.id} and v.id=i.variacao_id`;
  await t`update cupom c set usos=usos-1 from cupom_uso x where x.pedido_id=${p.id} and c.id=x.cupom_id`; await t`delete from cupom_uso where pedido_id=${p.id}`;
  await muda(t, p.id, 'cancelado'); await avisa(t, p, 'comprador', 'cancelado', `Seu pedido foi cancelado porque ${motivo}. Nada foi cobrado.`);
}
export async function venceReservas() {
  for (const { id, provedor_id } of await sql`select p.id,g.provedor_id from pedido p left join pagamento g on g.pedido_id=p.id and g.status='pendente' where p.status='aguardando_pagamento' and p.reserva_ate<now() order by p.reserva_ate limit 200`) try {
    if (provedor_id) await sincronizaPagamento(provedor_id);   // pode ter sido pago no último segundo
    await tx('prazo', async t => { const p = await trava(t, { id }); if (p.status !== 'aguardando_pagamento') return; await t`update pagamento set status='expirado' where pedido_id=${id} and status='pendente'`; await solta(t, p, 'o prazo de pagamento acabou'); });
  } catch (e) { console.error('vencimento', id, e instanceof Error ? e.message : ''); }   // um provedor com erro não trava os outros pedidos
}
async function reembolsa(t: T, p: Ped, motivo: string) {
  const [g] = await t`select id,valor from pagamento where pedido_id=${p.id} and status='aprovado' for update`; if (!g || (await t`select 1 from reembolso where pagamento_id=${g.id}`).length) return;
  const [r] = await t`insert into reembolso(pagamento_id,valor,motivo) values(${g.id},${g.valor},${motivo}) returning id`; await enfileira(t, 'reembolso', { id: r.id }, 'reembolso:' + r.id);
  await audita(t, null, 'reembolso pedido', 'pedido:' + p.numero, { valor: g.valor, motivo });
}
export async function fazReembolso(id: string) {
  const [r] = await sql`select r.*,g.provedor_id g_id,g.pedido_id from reembolso r join pagamento g on g.id=r.pagamento_id where r.id=${id}`; if (!r || r.status === 'feito') return;
  const x = await pagamento().reembolsar(r.g_id, r.valor, id);
  await tx('reembolso', async t => { const p = await trava(t, { id: r.pedido_id }); await t`update reembolso set status='feito',provedor_id=${x.id} where id=${id}`; await t`update pagamento set status='reembolsado' where id=${r.pagamento_id}`; await lanca(t, p, 'reembolso', -r.valor, id); await avisa(t, p, 'comprador', 'reembolso feito', `Devolvemos ${reais(r.valor)} pelo mesmo meio de pagamento.`); });
}
export const cancelar = (quem: { comprador?: string; seller?: string }, numero: number, motivo: string) => tx(quem.comprador ? 'comprador' : 'vendedor', async t => {
  const p = await trava(t, { numero, ...quem });
  if (p.status === 'aguardando_pagamento') { return solta(t, p, quem.comprador ? 'você pediu' : 'o vendedor não consegue atender'); }
  if (!(quem.comprador ? ['pago'] : ['pago', 'preparando']).includes(p.status)) throw new Falha('Este pedido não pode mais ser cancelado.');
  if ((await t`select 1 from envio where pedido_id=${p.id} and adaptador<>'retirada'`).length) throw new Falha('A etiqueta já foi comprada. Abra uma reclamação.');
  await devolveEstoque(t, p); await muda(t, p.id, 'cancelado'); await reembolsa(t, p, motivo); await t`update disputa set status='encerrada',decisao='pedido cancelado' where pedido_id=${p.id} and status<>'encerrada'`; await avisa(t, p, quem.comprador ? 'vendedor' : 'comprador', 'cancelado', `Motivo: ${motivo}`);
});

// ── Envio ──
export const preparar = (seller: string, numero: number) => tx('vendedor', async t => { const p = await trava(t, { numero, seller }); if (p.status !== 'pago') throw new Falha('Este pedido não está pago.'); await muda(t, p.id, 'preparando'); });
/** Dígito verificador da chave de 44 números (módulo 11). */
export const chaveValida = (c: string) => { if (!/^\d{44}$/.test(c)) return false; let s = 0; for (let i = 0; i < 43; i++) s += +c[42 - i] * (2 + i % 8); const r = s % 11; return +c[43] === (r < 2 ? 0 : 11 - r); };
export const anexaDocumento = (seller: string, numero: number, tipo: string, chave: string, arquivo: string | null) => tx('vendedor', async t => {
  const p = await trava(t, { numero, seller }); if (!['pago', 'preparando'].includes(p.status)) throw new Falha('Agora não dá para anexar documento.'); if (!chaveValida(chave)) throw new Falha('Chave inválida. Confira os 44 números.');
  if ((await t`select 1 from documento_fiscal where chave=${chave} or pedido_id=${p.id}`).length) throw new Falha('Este pedido já tem documento ou a chave já foi usada.');
  await t`insert into documento_fiscal(pedido_id,tipo,chave,arquivo) values(${p.id},${tipo},${chave},${arquivo})`;
});
export async function compraEtiqueta(seller: string, numero: number) {
  const [p] = await sql<Ped[]>`select * from pedido where numero=${numero} and seller_id=${seller}`; if (!p) throw NAO();
  if (p.status !== 'preparando') throw new Falha('Comece a preparar o pedido antes.');
  if (!(await sql`select 1 from documento_fiscal where pedido_id=${p.id}`).length) throw new Falha('Anexe a NF-e ou a DC-e antes da etiqueta.');
  if (p.entrega.adaptador === 'retirada') return tx('vendedor', async t => { const q = await trava(t, { id: p.id }); if (q.status !== 'preparando' || (await t`select 1 from envio where pedido_id=${p.id}`).length) throw new Falha('O pedido mudou. Atualize a página.'); const cod = String(randomInt(1e6)).padStart(6, '0');
    await t`insert into envio(pedido_id,adaptador,transportadora,servico,custo,prazo_dias,rastreio) values(${p.id},'retirada','Retirar','no local',0,1,${cod})`; await avisa(t, p, 'comprador', 'pronto para retirar', `Mostre o código ${cod} quando for buscar. Só passe o código com o produto na mão.`); });
  const e = await frete().comprar({ referencia: p.id, opcao: p.entrega });
  await tx('vendedor', async t => { const q = await trava(t, { id: p.id }); if (q.status !== 'preparando') throw new Falha('O pedido mudou. Atualize a página.');
    await t`insert into envio(pedido_id,adaptador,transportadora,servico,custo,prazo_dias,provedor_id,rastreio) values(${p.id},${frete().nome},${p.entrega.transportadora},${p.entrega.servico},${p.entrega.custo},${p.entrega.prazo},${e.id},${e.rastreio}) on conflict do nothing`; await lanca(t, p, 'frete', -p.entrega.custo, e.id); });
}
export const postar = (seller: string, numero: number) => tx('vendedor', async t => {
  const p = await trava(t, { numero, seller }), [e] = await t`select rastreio,transportadora from envio where pedido_id=${p.id} and sentido='ida' and adaptador<>'retirada'`; if (p.status !== 'preparando' || !e?.rastreio) throw new Falha('Falta a etiqueta com código de rastreio.');
  await muda(t, p.id, 'postado'); await avisa(t, p, 'comprador', 'postado', `Seu pedido saiu pela ${e.transportadora}. Rastreio: ${e.rastreio}`);
});
/** Retirada: o código que só o comprador vê prova que ele recebeu. */
export const entregarMao = (seller: string, numero: number, cod: string) => tx('vendedor', async t => {
  const p = await trava(t, { numero, seller }), [e] = await t`select rastreio from envio where pedido_id=${p.id} and sentido='ida' and adaptador='retirada'`; if (p.status !== 'preparando' || !e) throw new Falha('Este pedido não está pronto para retirada.'); if (!igual(e.rastreio, cod)) throw new Falha('Código errado. Peça ao comprador o código que aparece no pedido.');
  await muda(t, p.id, 'postado'); await muda(t, p.id, 'entregue'); await t`update pedido set entregue_em=now() where id=${p.id}`; await avisa(t, p, 'comprador', 'entregue', 'Você retirou seu pedido. Tem 7 dias para se arrepender e pode avaliar a compra.');
});
const EV: Record<string, string> = { postado: 'Objeto postado', em_transito: 'Em trânsito', saiu_para_entrega: 'Saiu para entrega', entregue: 'Entregue' };
export async function eventoFrete(id: string, codigo: string, em: string) {
  if (!EV[codigo]) return;
  await tx('transportadora', async t => {
    const [e] = await t`select * from envio where adaptador=${frete().nome} and provedor_id=${id}`; if (!e) throw new Error('envio desconhecido'); const p = await trava(t, { id: e.pedido_id });
    await t`insert into envio_evento(envio_id,codigo,descricao,em) values(${e.id},${codigo},${EV[codigo]},${em}) on conflict do nothing`;
    if (e.sentido === 'volta') { if (codigo === 'entregue') { await t`update disputa set responder_ate=now()+interval '2 days' where pedido_id=${p.id} and status<>'encerrada'`; await avisa(t, p, 'vendedor', 'devolução chegou', 'Confira o produto. Em 2 dias o reembolso sai sozinho.'); } return; }
    let s = p.status; const vai = async (x: string) => { await muda(t, p.id, x); s = x; };
    if (s === 'preparando') await vai('postado'); if (codigo !== 'postado' && s === 'postado' && codigo !== 'entregue') await vai('em_transito');
    if (codigo === 'entregue' && ['postado', 'em_transito'].includes(s)) { await vai('entregue'); await t`update pedido set entregue_em=${em} where id=${p.id}`; await avisa(t, p, 'comprador', 'entregue', 'Seu pedido chegou. Você tem 7 dias para se arrepender e pode avaliar a compra.'); }
  });
}

// ── Pós-venda ──
export const noPrazo = (d: Date | null) => !!d && new Date(new Date(d).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) + 'T23:59:59-03:00').getTime() + 7 * 864e5 >= Date.now();
export const abrirDisputa = (uid: string, numero: number, tipo: string, motivo: string) => tx('comprador', async t => {
  const p = await trava(t, { numero, comprador: uid }), cfg = await config(t);
  if ((await t`select 1 from disputa where pedido_id=${p.id} and status<>'encerrada'`).length) throw new Falha('Já existe uma solicitação aberta neste pedido.');
  if (tipo === 'arrependimento') { if (p.status !== 'entregue' || !noPrazo(p.entregue_em)) throw new Falha('O prazo de 7 dias para se arrepender já passou.'); }
  else if (!['pago', 'preparando', 'postado', 'em_transito', 'entregue'].includes(p.status) || (p.entregue_em && Date.now() - +p.entregue_em > 90 * 864e5)) throw new Falha('Este pedido não aceita mais reclamação.');
  const [d] = await t`insert into disputa(pedido_id,tipo,motivo,responder_ate) values(${p.id},${tipo},${motivo},now()+${tipo === 'arrependimento' ? 14 : cfg.disputa_dias}*interval '1 day') returning id`;
  if (tipo === 'arrependimento') await comecaVolta(t, p); await avisa(t, p, 'vendedor', tipo === 'arrependimento' ? 'devolução' : 'reclamação', motivo); return d.id;
});
const comecaVolta = async (t: T, p: Ped) => { await muda(t, p.id, 'devolucao'); await enfileira(t, 'volta', { pedido: p.id }, 'volta:' + p.id); };
export async function etiquetaVolta(id: string) {
  const [d] = await sql`select d.id,p.entrega from disputa d join pedido p on p.id=d.pedido_id where p.id=${id} and p.status='devolucao' and d.status<>'encerrada'`; if (!d) return;
  if (d.entrega.adaptador === 'retirada') { await tx('sistema', async t => { const p = await trava(t, { id }); if ((await t`select 1 from envio where pedido_id=${id} and sentido='volta'`).length) return; await t`insert into envio(pedido_id,sentido,adaptador,transportadora,servico,custo,prazo_dias) values(${id},'volta','retirada','Devolver','no local',0,14)`; await avisa(t, p, 'comprador', 'como devolver', 'Leve o produto ao mesmo lugar onde você retirou.'); }); return; }
  const e = await frete().comprar({ referencia: d.id, opcao: d.entrega });
  await tx('sistema', async t => { const p = await trava(t, { id }); await t`insert into envio(pedido_id,sentido,adaptador,transportadora,servico,custo,prazo_dias,provedor_id,rastreio) values(${id},'volta',${frete().nome},${d.entrega.transportadora},${d.entrega.servico},${d.entrega.custo},${d.entrega.prazo},${e.id},${e.rastreio}) on conflict do nothing`; await lanca(t, p, 'frete', -d.entrega.custo, e.id); await avisa(t, p, 'comprador', 'etiqueta de devolução pronta', `Use o código ${e.rastreio}. A devolução é por nossa conta.`); });
}
async function terminaDevolucao(t: T, p: Ped, aoEstoque: boolean, motivo: string) { await muda(t, p.id, 'devolvido'); if (aoEstoque) await devolveEstoque(t, p); await reembolsa(t, p, motivo); await t`update disputa set status='encerrada',decisao=${motivo} where pedido_id=${p.id} and status<>'encerrada'`; }
export const receberDevolucao = (seller: string, numero: number, aoEstoque: boolean) => tx('vendedor', async t => { const p = await trava(t, { numero, seller }); if (p.status !== 'devolucao') throw new Falha('Este pedido não está em devolução.'); await terminaDevolucao(t, p, aoEstoque, 'devolução recebida'); });
/** Vendedor aceita ou recusa; recusa vai para o admin decidir. O admin decide de vez. */
export const responderDisputa = (quem: { seller?: string; admin?: string }, numero: number, aceita: boolean, texto: string) => tx(quem.admin ? 'admin' : 'vendedor', async t => {
  const p = await trava(t, { numero, ...(quem.seller ? { seller: quem.seller } : {}) }), [d] = await t`select * from disputa where pedido_id=${p.id} and status<>'encerrada' for update`; if (!d) throw new Falha('Não há solicitação aberta.');
  if (quem.seller && (d.status !== 'aberta' || d.tipo === 'arrependimento')) throw new Falha(d.tipo === 'arrependimento' ? 'Arrependimento em 7 dias é direito do comprador. Confirme quando o produto chegar.' : 'Esta solicitação está com o admin.');
  if (quem.admin) await audita(t, quem.admin, aceita ? 'disputa: reembolsar' : 'disputa: negar', 'pedido:' + numero, { texto });
  if (!aceita && quem.seller) { await t`update disputa set status='mediacao',resposta=${texto} where id=${d.id}`; return; }
  if (!aceita) { await t`update disputa set status='encerrada',decisao=${texto},decidida_por=${quem.admin!} where id=${d.id}`; if (p.status === 'devolucao') await muda(t, p.id, 'entregue'); return avisa(t, p, 'comprador', 'solicitação encerrada', texto); }
  await t`update disputa set resposta=${texto},decidida_por=${quem.admin ?? null} where id=${d.id}`;
  if (p.status === 'entregue' && !quem.admin) { await comecaVolta(t, p); await t`update disputa set responder_ate=now()+interval '14 days' where id=${d.id}`; }
  else if (['pago', 'preparando'].includes(p.status)) { await devolveEstoque(t, p); await muda(t, p.id, 'cancelado'); await reembolsa(t, p, 'reclamação aceita'); await t`update disputa set status='encerrada',decisao=${texto} where id=${d.id}`; }
  else { if (p.status !== 'devolucao') await muda(t, p.id, 'devolucao'); await terminaDevolucao(t, p, false, 'reclamação aceita'); }
  await avisa(t, p, 'comprador', 'solicitação aceita', texto);
});
export async function venceDisputas() {
  for (const { pedido_id } of await sql`select pedido_id from disputa where status='aberta' and responder_ate<now() limit 50`) await tx('prazo', async t => {
    const p = await trava(t, { id: pedido_id }), [d] = await t`select * from disputa where pedido_id=${p.id} and status='aberta' and responder_ate<now() for update`; if (!d) return;
    const chegou = (await t`select 1 from envio e join envio_evento v on v.envio_id=e.id where e.pedido_id=${p.id} and e.sentido='volta' and v.codigo='entregue'`).length;
    if (p.status === 'devolucao' && chegou) await terminaDevolucao(t, p, false, 'prazo do vendedor vencido'); else await t`update disputa set status='mediacao' where id=${d.id}`;
  });
}
export const mensagem = (u: Usuario, numero: number, texto: string, painel: boolean) => sql.begin(async t => { const p = await trava(t, painel ? { numero, seller: u.seller_id! } : { numero, comprador: u.id }); await t`insert into mensagem(pedido_id,autor_id,texto) values(${p.id},${u.id},${texto})`; await avisa(t, p, painel ? 'comprador' : 'vendedor', 'mensagem nova', 'Você recebeu uma mensagem neste pedido.'); });
export async function avaliar(uid: string, item: string, np: number, nl: number, texto: string, foto: Buffer | null) {
  const nome = foto && await gravaImagem(foto);
  const r = await sql`insert into avaliacao(pedido_item_id,usuario_id,nota_produto,nota_loja,texto,foto) select i.id,${uid},${np},${nl},${texto || null},${nome} from pedido_item i join pedido p on p.id=i.pedido_id where i.id=${item} and p.comprador_id=${uid} and p.status='entregue' on conflict do nothing returning 1`;
  if (!r.length && nome) await apaga(nome);
  if (!r.length) throw new Falha('Só dá para avaliar uma vez, depois da entrega.');
}
