import 'server-only';
import { audita, Falha, sha, sql } from './base';
const MUITAS = 'Muitas tentativas. Espere alguns minutos e tente de novo.';
/** Janela fixa, atômica no banco: vale para todos os processos do site. */
export async function limitar(chave: string, max: number, segundos: number) {
  const [r] = await sql`insert into limite_tentativa(chave,contagem,janela_ate) values(${chave},1,now()+${segundos}*interval '1 second')
    on conflict(chave) do update set contagem=case when limite_tentativa.janela_ate<now() then 1 else limite_tentativa.contagem+1 end,
      janela_ate=case when limite_tentativa.janela_ate<now() then excluded.janela_ate else limite_tentativa.janela_ate end returning contagem`;
  if (r.contagem > max) throw new Falha(MUITAS);
}
/** Conta ANTES de conferir a senha, para chutes simultâneos não furarem. Bloqueio dobra a cada erro, até 1 hora. */
export async function tentativa(chave: string, livres: number) {
  const ok = await sql.begin(async t => {
    await t`insert into limite_tentativa(chave,contagem,janela_ate) values(${chave},0,now()+interval '1 day') on conflict do nothing`;
    const [r] = await t`select contagem, bloqueado_ate>now() as preso, janela_ate<now() as velha from limite_tentativa where chave=${chave} for update`;
    if (r.preso) return false;
    const n = (r.velha ? 0 : r.contagem) + 1, min = n >= livres ? Math.min(60, 2 ** (n - livres)) : 0;
    await t`update limite_tentativa set contagem=${n}, janela_ate=now()+interval '1 day', bloqueado_ate=${min ? new Date(Date.now() + min * 60000) : null} where chave=${chave}`;
    if (min) await audita(t, null, 'bloqueio por tentativas', 'chave:' + sha(chave).slice(0, 16), { erros: n, minutos: min });
    return true;
  });
  if (!ok) throw new Falha(MUITAS);
}
export const libera = (...chaves: string[]) => sql`delete from limite_tentativa where chave = any(${chaves})`;
