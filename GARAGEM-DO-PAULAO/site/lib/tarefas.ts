import 'server-only';
import { sql, TESTE } from './base';
import { cobrar, etiquetaVolta, eventoFrete, fazReembolso, perguntaAberto, sincronizaEnvio, sincronizaPagamento, venceDisputas, venceReservas } from './pedido';
import { pagamento } from './provedores';
const FAZ: Record<string, (d: any) => Promise<unknown>> = {
  email: async d => { if (!TESTE) throw new Error('E-mail real entra na Fase 3'); await sql`insert into email_saida(para,assunto,corpo) values(${d.para},${d.assunto},${d.corpo})`; },
  cobranca: d => cobrar(d.pedido), reembolso: d => fazReembolso(d.id), volta: d => etiquetaVolta(d.pedido),
  cancela_cobranca: async d => { await pagamento(d.provedor).cancelar?.(d.id); await sincronizaPagamento(d.id, d.provedor); }, sobra: d => pagamento(d.provedor).reembolsar(d.id, d.valor, 'sobra:' + d.id),
  webhook: async d => { const [w] = await sql`select * from webhook_evento where provedor=${d.provedor} and evento_id=${d.evento}`; if (!w || w.processado_em) return;
    if (d.provedor === 'pagamento') await sincronizaPagamento(w.corpo.data.id, 'mock'); else if (d.provedor === 'mercadopago') await sincronizaPagamento(w.corpo.data.id, 'mercadopago'); else if (d.provedor === 'melhorenvio') await sincronizaEnvio(w.corpo.data.id, 'melhorenvio'); else await eventoFrete(w.corpo.data.id, w.corpo.evento, w.corpo.em);
    await sql`update webhook_evento set processado_em=now() where provedor=${d.provedor} and evento_id=${d.evento}`; },
};
/** Pega uma tarefa por vez; se o processo cair, outra tentativa pega depois de 1 minuto. */
export async function umaTarefa() {
  const [f] = await sql`update fila set travado_ate=now()+interval '1 minute',tentativas=tentativas+1 where id=(select id from fila where feito_em is null and tentativas<10 and executar_em<=now() and (travado_ate is null or travado_ate<now()) order by executar_em,id for update skip locked limit 1) returning *`;
  if (!f) return false;
  try { await FAZ[f.tipo](f.dados); await sql`update fila set feito_em=now(),erro=null where id=${f.id}`; }
  catch (e) { const m = e instanceof Error ? e.message.slice(0, 200) : 'erro'; console.error('tarefa', f.id, f.tipo, m); await sql`update fila set erro=${m},travado_ate=null,executar_em=now()+${Math.min(3600, 2 ** f.tentativas)}*interval '1 second' where id=${f.id}`; }
  return true;
}
export async function prazos() {
  for (const f of [venceReservas, venceDisputas, perguntaAberto]) try { await f(); } catch (e) { console.error('prazo', e instanceof Error ? e.message : ''); }
  await sql`delete from sessao where expira_em<now()`; await sql`delete from limite_tentativa where janela_ate<now() and (bloqueado_ate is null or bloqueado_ate<now())`; await sql`delete from fila where feito_em<now()-interval '30 days'`;
}
