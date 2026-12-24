import 'server-only';
import { audita, config, decifra, email, enfileira, env, Falha, igual, reais, sql, tx, type T } from './base';
import { carrega, linhas, type Item } from './carrinho';
import type { Usuario } from './conta';
import { calcula, type Cupom } from './preco';
import { randomInt } from 'node:crypto';
import { documentoValido } from './documento';
import { apaga, gravaImagem } from './midia';
import { recusaCartao } from './mercadopago';
import { frete, pagamento, type Metodo, type Opcao, type Parte, type Remessa } from './provedores';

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
export const volumes = (i: Item[]) => i.map(x => ({ peso_g: x.peso_g, altura: x.altura, largura: x.largura, comprimento: x.comprimento, qtd: x.q, id: x.v, valor: x.preco }));
export type Entrega = Opcao & { cobrado: number };
export async function cotar(itens: Item[], cep: string): Promise<Entrega[]> {
  if (!itens.length) return [];
  const cfg = await config(), sub = itens.reduce((s, i) => s + i.preco * i.q, 0), o = await frete().cotar({ de: itens[0].cep_origem, para: cep, volumes: volumes(itens) }).catch(e => { console.error('cotação', e instanceof Error ? e.message : ''); return [] as Opcao[]; });   // sem cotação a página continua de pé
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
/** O boleto pago no último dia ainda leva dias para compensar; a reserva precisa durar mais que o vencimento. */
export const FOLGA_BOLETO = 5;
export async function criarPedido(u: Usuario, d: { endereco: string; frete: string; metodo: Metodo; parcelas: number; cupom: string; chave: string; total_visto: number }): Promise<number> {
  if (!u.verificado) throw new Falha('Confirme seu e-mail antes de comprar.');
  const [ja] = await sql`select numero from pedido where comprador_id=${u.id} and chave_idempotencia=${d.chave}`; if (ja) return ja.numero;
  const ls = await linhas(u), foto = await carrega(sql, ls); if (!foto.length) throw new Falha('Seu carrinho está vazio.');
  const [e] = await sql`select destinatario,cep,rua,numero,complemento,bairro,cidade,uf,documento_cifrado,telefone from endereco where id=${d.endereco} and usuario_id=${u.id}`; if (!e) throw new Falha('Escolha um endereço.');
  if ((!e.documento_cifrado || !e.telefone) && [pagamento().nome, frete().nome].some(n => n !== 'mock')) throw new Falha('Este endereço está sem CPF ou celular. Volte ao primeiro passo e cadastre de novo.');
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
    const ate = new Date(Date.now() + (d.metodo === 'boleto' ? (cfg.boleto_dias + FOLGA_BOLETO) * 1440 : Math.max(30, cfg.reserva_minutos)) * 60000);
    const [ped] = await t`insert into pedido(comprador_id,seller_id,chave_idempotencia,subtotal,desconto,desconto_pix,frete,total,endereco,entrega,reserva_ate)
      values(${u.id},${it[0].seller_id},${d.chave},${p.subtotal},${p.desconto},${p.pix},${p.frete},${p.total},${t.json(e as never)},${t.json(op as never)},${ate}) returning id,numero`;
    for (const i of it) {
      await t`insert into pedido_item(pedido_id,variacao_id,titulo,preco,quantidade) values(${ped.id},${i.v},${i.titulo + (i.variacao ? `, ${i.variacao}` : '')},${i.preco},${i.q})`;
      await t`update variacao set reservado=reservado+${i.q} where id=${i.v}`;
    }
    if (cup) { await t`update cupom set usos=usos+1 where id=${cup.id}`; await t`insert into cupom_uso values(${cup.id},${ped.id},${u.id})`; }
    await t`insert into pedido_evento(pedido_id,para) values(${ped.id},'aguardando_pagamento')`;
    await t`insert into consentimento(usuario_id,documento,versao) select ${u.id},${'termos e privacidade no pedido ' + ped.numero},coalesce(string_agg(slug||' v'||versao,', ' order by slug),'1') from conteudo where slug in ('termos','privacidade')`;
    await t`insert into pagamento(pedido_id,provedor,metodo,parcelas,valor) values(${ped.id},${pagamento().nome},${d.metodo},${d.parcelas},${p.total})`;
    await t`delete from carrinho_item where usuario_id=${u.id}`;
    return { numero: ped.numero as number, id: ped.id as string };
  });
  if (r.id) await enfileira(sql, 'cobranca', { pedido: r.id }, 'cobranca:' + r.id).then(() => cobrar(r.id!)).catch(e => console.error('cobrança fica para a fila', e instanceof Error ? e.message : ''));
  return r.numero;
}
/** Cria a cobrança no provedor. Pode repetir: a referência é o id do pedido. */
export async function cobrar(id: string) {
  const g = await cobranca(id); if (!g || (g.metodo === 'cartao' && pagamento(g.provedor).cartaoNaTela)) return;
  const c = await pagamento(g.provedor).criar(g.dados); await sql`update pagamento set provedor_id=${c.id},dados=${sql.json(c.mostrar)} where id=${g.id} and provedor_id is null`;
}
async function cobranca(id: string) {
  const [g] = await sql`select g.id,g.valor,g.metodo,g.parcelas,g.provedor,p.numero,p.endereco,extract(epoch from p.reserva_ate-p.criado_em)/60 minutos,u.email from pagamento g join pedido p on p.id=g.pedido_id join usuario u on u.id=p.comprador_id where p.id=${id} and p.status='aguardando_pagamento' and g.provedor_id is null`; if (!g) return null;
  const e = g.endereco, minutos = Math.round(+g.minutos) - (g.metodo === 'boleto' ? FOLGA_BOLETO * 1440 : 0);
  return { id: g.id as string, metodo: g.metodo as Metodo, provedor: g.provedor as string, parcelas: g.parcelas as number, dados: { referencia: id, valor: g.valor as number, metodo: g.metodo as Metodo, minutos, pagador: { nome: e.destinatario as string, email: g.email as string, documento: decifra(e.documento_cifrado ?? '') ?? '', endereco: e } } };
}
/** Cartão: uma tentativa por vez. Recusado, o pedido continua aberto e a pessoa tenta outro cartão. */
export async function pagarCartao(uid: string, numero: number, cartao: { token: string; bandeira: string; tipo: string }) {
  const [p] = await sql`select id from pedido where numero=${numero} and comprador_id=${uid}`; if (!p) throw NAO(); const g = await cobranca(p.id); if (!g || g.metodo !== 'cartao' || !pagamento(g.provedor).cartaoNaTela) throw new Falha('Este pedido não está esperando cartão.');
  if (!(await sql`update pagamento set cobrando_ate=now()+interval '2 minutes' where id=${g.id} and provedor_id is null and (cobrando_ate is null or cobrando_ate<now()) returning 1`).length) throw new Falha('Já estamos falando com o banco. Espere um instante e atualize a página.');
  // Sem resposta, a trava fica os 2 minutos: a cobrança pode ter dado certo e o aviso do provedor a encontra pela referência.
  const c = await pagamento(g.provedor).criar({ ...g.dados, cartao: { ...cartao, parcelas: g.parcelas } });
  if (c.status === 'recusado') { await sql`update pagamento set cobrando_ate=null where id=${g.id}`; throw recusaCartao(c.motivo); }
  await sql`update pagamento set provedor_id=${c.id},cobrando_ate=null where id=${g.id} and provedor_id is null`; if (c.analise) await sql`update pedido set reserva_ate=greatest(reserva_ate,now()+interval '3 days') where id=${p.id} and status='aguardando_pagamento'`;
  await sincronizaPagamento(c.id, g.provedor).catch(e => console.error('cartão fica para o aviso', e instanceof Error ? e.message : ''));
}

// ── Pagamento: o status só muda depois de perguntar ao provedor ──
export async function sincronizaPagamento(pid: string, nome = pagamento().nome) {
  const r = await pagamento(nome).consultar(pid); if (!r) throw new Error('pagamento desconhecido no provedor');
  await tx('pagamento:' + nome, async t => {
    let [g0] = await t`select pedido_id from pagamento where provedor=${nome} and provedor_id=${pid}`;
    if (!g0) { // o provedor respondeu, mas nós caímos antes de gravar: a referência diz de quem é
      if (!/^[0-9a-f-]{36}$/.test(r.referencia) || !['aprovado', 'pendente'].includes(r.status)) return;
      const [d] = await t`select pedido_id,provedor_id from pagamento where provedor=${nome} and pedido_id=${r.referencia} for update`; if (!d) return;
      if (!d.provedor_id) { await t`update pagamento set provedor_id=${pid},cobrando_ate=null where provedor=${nome} and pedido_id=${r.referencia}`; g0 = d; }
      else { if (r.status === 'aprovado') { await enfileira(t, 'sobra', { provedor: nome, id: pid, valor: r.valor }, 'sobra:' + pid); await audita(t, null, 'cobrança repetida, devolvendo', 'pedido:' + r.referencia, { valor: r.valor }); } return; }
    }
    const p = await trava(t, { id: g0.pedido_id }), [g] = await t`select * from pagamento where provedor=${nome} and provedor_id=${pid} for update`;
    await t`update pagamento set consultado_em=now(),dados=dados||${t.json(r.mostrar)} where id=${g.id}`;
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
    } else if (r.status === 'reembolsado' && g.status === 'aprovado' && !(await t`select 1 from reembolso where pagamento_id=${g.id}`).length && !(await t`select 1 from auditoria where acao='reembolso feito fora do site' and alvo=${'pedido:' + p.numero}`).length) {
      await audita(t, null, 'reembolso feito fora do site', 'pedido:' + p.numero, { valor: g.valor }); await avisa(t, p, 'vendedor', 'reembolso feito fora do site', 'O dinheiro foi devolvido direto no provedor. Se ainda não postou, cancele o pedido.');
    }
  });
}
const lanca = (t: T, p: Ped, tipo: string, valor: number, ref: string) => t`insert into lancamento(seller_id,pedido_id,tipo,valor,referencia) values(${p.seller_id},${p.id},${tipo},${valor},${ref}) on conflict do nothing`;
const devolveEstoque = (t: T, p: Ped) => t`update variacao v set estoque=estoque+i.quantidade from pedido_item i where i.pedido_id=${p.id} and v.id=i.variacao_id`;
/** Pedido que não foi pago: libera estoque e cupom. */
async function solta(t: T, p: Ped, motivo: string) {
  await t`update variacao v set reservado=reservado-i.quantidade from pedido_item i where i.pedido_id=${p.id} and v.id=i.variacao_id`;
  await t`update cupom c set usos=usos-1 from cupom_uso x where x.pedido_id=${p.id} and c.id=x.cupom_id`; await t`delete from cupom_uso where pedido_id=${p.id}`;
  for (const g of await t`select provedor,provedor_id from pagamento where pedido_id=${p.id} and status='pendente' and provedor_id is not null`) if (pagamento(g.provedor).cancelar) await enfileira(t, 'cancela_cobranca', { provedor: g.provedor, id: g.provedor_id }, 'cancela:' + g.provedor_id);
  await muda(t, p.id, 'cancelado'); await avisa(t, p, 'comprador', 'cancelado', `Seu pedido foi cancelado porque ${motivo}. Nada foi cobrado.`);
}
export async function venceReservas() {
  for (const { id, provedor_id, provedor } of await sql`select p.id,g.provedor_id,g.provedor from pedido p left join pagamento g on g.pedido_id=p.id and g.status='pendente' where p.status='aguardando_pagamento' and p.reserva_ate<now() order by p.reserva_ate limit 200`) try {
    if (provedor_id) await sincronizaPagamento(provedor_id, provedor);   // pode ter sido pago no último segundo
    await tx('prazo', async t => { const p = await trava(t, { id }); if (p.status !== 'aguardando_pagamento') return; await solta(t, p, 'o prazo de pagamento acabou'); await t`update pagamento set status='expirado' where pedido_id=${id} and status='pendente'`; });
  } catch (e) { console.error('vencimento', id, e instanceof Error ? e.message : ''); }   // um provedor com erro não trava os outros pedidos
}
/** O aviso pode se perder: pergunta ao provedor de tempos em tempos sobre o que está em aberto. */
export async function perguntaAberto() {
  const g = await sql`update pagamento set consultado_em=now() where id in (select id from pagamento where (status='pendente' or (status='expirado' and criado_em>now()-interval '15 days')) and provedor<>'mock' and provedor_id is not null and criado_em>now()-interval '30 days' and (consultado_em is null or consultado_em<now()-case when status='expirado' then interval '1 hour' when criado_em>now()-interval '2 hours' then interval '20 seconds' else interval '15 minutes' end) order by consultado_em nulls first limit 10) returning provedor,provedor_id`;
  const e = await sql`update envio set consultado_em=now() where id in (select e.id from envio e join pedido p on p.id=e.pedido_id where e.adaptador not in ('mock','retirada') and e.provedor_id is not null and p.status in ('preparando','postado','em_transito','devolucao') and (e.consultado_em is null or e.consultado_em<now()-interval '10 minutes') and not exists(select 1 from envio_evento v where v.envio_id=e.id and v.codigo='entregue') order by e.consultado_em nulls first limit 10) returning adaptador,provedor_id`;
  for (const r of await Promise.allSettled([...g.map(x => sincronizaPagamento(x.provedor_id, x.provedor)), ...e.map(x => sincronizaEnvio(x.provedor_id, x.adaptador))])) if (r.status === 'rejected') console.error('consulta', r.reason instanceof Error ? r.reason.message : '');
}
async function reembolsa(t: T, p: Ped, motivo: string) {
  const [g] = await t`select id,valor from pagamento where pedido_id=${p.id} and status='aprovado' for update`; if (!g || (await t`select 1 from reembolso where pagamento_id=${g.id}`).length) return;
  const [r] = await t`insert into reembolso(pagamento_id,valor,motivo) values(${g.id},${g.valor},${motivo}) returning id`; await enfileira(t, 'reembolso', { id: r.id }, 'reembolso:' + r.id);
  await audita(t, null, 'reembolso pedido', 'pedido:' + p.numero, { valor: g.valor, motivo });
}
export async function fazReembolso(id: string) {
  const [r] = await sql`select r.*,g.provedor_id g_id,g.provedor,g.pedido_id from reembolso r join pagamento g on g.id=r.pagamento_id where r.id=${id}`; if (!r || r.status === 'feito') return;
  const x = await pagamento(r.provedor).reembolsar(r.g_id, r.valor, id);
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
  const f = frete(p.entrega.adaptador), e = await f.comprar(await remessa(p, p.id)), custo = e.custo ?? p.entrega.custo;
  await tx('vendedor', async t => { const q = await trava(t, { id: p.id }); if (q.status !== 'preparando') throw new Falha('O pedido mudou. Atualize a página.');
    await t`insert into envio(pedido_id,adaptador,transportadora,servico,custo,prazo_dias,provedor_id,rastreio) values(${p.id},${f.nome},${p.entrega.transportadora},${p.entrega.servico},${custo},${p.entrega.prazo},${e.id},${e.rastreio}) on conflict do nothing`; await lanca(t, p, 'frete', -custo, e.id); });
}
const DO_MOCK = (e: { adaptador: string }) => e.adaptador === 'mock';
async function remessa(p: Ped, referencia: string, volta?: string): Promise<Remessa> {
  const [x] = await sql`select p.endereco,u.email,s.nome,s.cep_origem,s.documento_cifrado,s.configuracao c,su.email s_email,(select row_to_json(d) from documento_fiscal d where d.pedido_id=p.id limit 1) doc from pedido p join usuario u on u.id=p.comprador_id join seller s on s.id=p.seller_id join usuario su on su.id=s.usuario_id where p.id=${p.id}`;
  const itens = (await sql`select titulo,preco,quantidade qtd from pedido_item where pedido_id=${p.id}`) as unknown as Remessa['itens'], e = x.endereco, o = x.c.origem ?? {}, sd = decifra(x.documento_cifrado) ?? '';
  if (!DO_MOCK(p.entrega)) { if (!documentoValido(sd) || !o.rua || !o.telefone) throw new Falha('Complete o endereço de postagem em Painel, Loja, antes de comprar a etiqueta.'); if (!e.documento_cifrado || !e.telefone) throw new Falha('O pedido está sem o CPF ou o celular do comprador. Peça pela conversa.'); }
  const remetente: Parte = { nome: x.nome, email: x.s_email, telefone: o.telefone ?? '', documento: sd, ie: o.ie, rua: o.rua ?? '', numero: o.numero ?? '', complemento: o.complemento, bairro: o.bairro ?? '', cidade: o.cidade ?? '', uf: o.uf ?? '', cep: x.cep_origem };
  return { referencia, numero: p.numero, opcao: p.entrega, remetente, destinatario: { nome: e.destinatario, email: x.email, telefone: e.telefone ?? '', documento: decifra(e.documento_cifrado ?? '') ?? '', rua: e.rua, numero: e.numero, complemento: e.complemento, bairro: e.bairro, cidade: e.cidade, uf: e.uf, cep: e.cep }, itens, documento: x.doc ?? { tipo: '', chave: '' }, volta };
}
/** Pergunta à transportadora como está a etiqueta e aplica o que mudou. */
export async function sincronizaEnvio(id: string, nome: string) {
  const r = await frete(nome).consultar!(id), [e] = await sql`update envio set consultado_em=now(),rastreio=${r.rastreio} where adaptador=${nome} and provedor_id=${id} returning id,pedido_id`; if (!e) return;
  for (const v of r.eventos) await eventoFrete(id, v.codigo, v.em, nome);
  if (r.problema) await tx('transportadora', async t => { if (!(await t`select 1 from envio_evento where envio_id=${e.id} and codigo=${r.problema!.codigo}`).length) { const p = await trava(t, { id: e.pedido_id }); await t`insert into envio_evento(envio_id,codigo,descricao,em) values(${e.id},${r.problema!.codigo},${r.problema!.texto},now()) on conflict do nothing`; await avisa(t, p, 'vendedor', 'problema no envio', r.problema!.texto + '. Confira no Melhor Envio.'); } });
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
export async function eventoFrete(id: string, codigo: string, em: string, nome = 'mock') {
  if (!EV[codigo]) return;
  await tx('transportadora', async t => {
    const [e] = await t`select * from envio where adaptador=${nome} and provedor_id=${id}`; if (!e) throw new Error('envio desconhecido'); const p = await trava(t, { id: e.pedido_id });
    if (!(await t`insert into envio_evento(envio_id,codigo,descricao,em) values(${e.id},${codigo},${EV[codigo]},${em}) on conflict do nothing returning 1`).length) return;   // repetido não reabre prazo nem manda outro e-mail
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
/** Sem etiqueta automática (mais de um pacote, saldo, recusa) o vendedor é avisado e informa como devolver. */
export async function etiquetaVolta(id: string) {
  try { await compraVolta(id); } catch (e) {
    if (e instanceof Falha) await tx('sistema', async t => { const p = await trava(t, { id }), alvo = 'pedido:' + p.numero; if ((await t`select 1 from auditoria where acao='devolução sem etiqueta automática' and alvo=${alvo}`).length) return; await audita(t, null, 'devolução sem etiqueta automática', alvo, { motivo: e.message }); await avisa(t, p, 'vendedor', 'devolução precisa de você', `A etiqueta não saiu sozinha: ${e.message} Abra o pedido e diga ao comprador como devolver.`); });
    throw e;
  }
}
/** Código de postagem ou instrução escrita pelo vendedor. Não vale se já existe etiqueta paga. */
export const voltaManual = (seller: string, numero: number, codigo: string) => tx('vendedor', async t => {
  const p = await trava(t, { numero, seller }); if (p.status !== 'devolucao') throw new Falha('Este pedido não está em devolução.');
  if ((await t`select 1 from envio where pedido_id=${p.id} and sentido='volta' union all select 1 from compra_frete c join disputa d on d.id=c.referencia where d.pedido_id=${p.id} and (c.etapa in ('paga','gerada') or c.travado_ate>now())`).length) throw new Falha('Já existe uma etiqueta de devolução. Atualize a página.');
  await t`insert into envio(pedido_id,sentido,adaptador,transportadora,servico,custo,prazo_dias,rastreio) values(${p.id},'volta','manual','Combinado','com o vendedor',0,14,${codigo})`; await avisa(t, p, 'comprador', 'como devolver', codigo);
});
async function compraVolta(id: string) {
  const [d] = await sql`select d.id,p.entrega from disputa d join pedido p on p.id=d.pedido_id where p.id=${id} and p.status='devolucao' and d.status<>'encerrada' and not exists(select 1 from envio e where e.pedido_id=p.id and e.sentido='volta')`; if (!d) return;
  if (d.entrega.adaptador === 'retirada') { await tx('sistema', async t => { const p = await trava(t, { id }); if ((await t`select 1 from envio where pedido_id=${id} and sentido='volta'`).length) return; await t`insert into envio(pedido_id,sentido,adaptador,transportadora,servico,custo,prazo_dias) values(${id},'volta','retirada','Devolver','no local',0,14)`; await avisa(t, p, 'comprador', 'como devolver', 'Leve o produto ao mesmo lugar onde você retirou.'); }); return; }
  const [q] = await sql<Ped[]>`select * from pedido where id=${id}`, [ida] = await sql`select provedor_id from envio where pedido_id=${id} and sentido='ida'`, f = frete(d.entrega.adaptador), e = await f.comprar(await remessa(q, d.id, ida?.provedor_id)), custo = e.custo ?? d.entrega.custo, dc = DO_MOCK(d.entrega) ? d.entrega : { ...d.entrega, transportadora: 'Correios', servico: d.entrega.id === 'me-2' ? 'SEDEX' : 'PAC' };
  await tx('sistema', async t => { const p = await trava(t, { id }); await t`insert into envio(pedido_id,sentido,adaptador,transportadora,servico,custo,prazo_dias,provedor_id,rastreio) values(${id},'volta',${f.nome},${dc.transportadora},${dc.servico},${custo},${d.entrega.prazo},${e.id},${e.rastreio}) on conflict do nothing`; await lanca(t, p, 'frete', -custo, e.id); await avisa(t, p, 'comprador', 'etiqueta de devolução pronta', `Use o código ${e.rastreio}. A devolução é por nossa conta.`); });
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
