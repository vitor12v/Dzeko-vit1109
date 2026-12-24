import { enfileira, Falha, sha, sql } from '@/lib/base'; import { limitar } from '@/lib/limite'; import { confereME } from '@/lib/melhorenvio'; import { chaveDoMP, confereAssinatura } from '@/lib/provedores';
export async function POST(r: Request, { params }: { params: Promise<{ rota: string }> }) {
  const { rota } = await params; if (!['pagamento', 'frete'].includes(rota)) return new Response(null, { status: 404 }); const id = new URL(r.url).searchParams.get('data.id') ?? '';
  const me = rota === 'frete' && r.headers.has('x-me-signature'), mp = rota === 'pagamento' && /^ORD[A-Z0-9]{10,40}$/i.test(id), quem = me ? 'melhorenvio' : mp ? 'mercadopago' : rota;
  // Quem não assina não faz o servidor guardar nada. O Melhor Envio assina o próprio corpo, então ali ele é lido antes, com limite de tamanho e de vezes.
  const recusa = async (motivo: string) => { try { await limitar('webhook-ruim', 60, 60); await sql`insert into webhook_rejeitado(provedor,motivo) values(${quem},${motivo})`; } catch (e) { if (!(e instanceof Falha)) throw e; } return new Response(null, { status: 401 }); };
  if (!me) { const ruim = confereAssinatura(r.headers, id, mp ? chaveDoMP() : undefined); if (ruim) return recusa(ruim); } if (!(+(r.headers.get('content-length') ?? 1e9) <= 65536)) return new Response(null, { status: 413 });
  const texto = await r.text(); if (me && !confereME(texto, r.headers.get('x-me-signature'))) return recusa('assinatura errada');
  let c: any; try { c = JSON.parse(texto); } catch { c = null; } if (me ? !/^[0-9a-f-]{36}$/i.test(c?.data?.id ?? '') : c?.data?.id !== id) return recusa('corpo inválido');
  // Dos provedores reais guarda só o id: o resto pode ter dado pessoal, e a situação é sempre perguntada a eles.
  const ev = me ? sha(texto) : r.headers.get('x-request-id')!, guarda = me || mp ? { data: { id: c.data.id } } : c;
  await sql.begin(async t => { const n = await t`insert into webhook_evento(provedor,evento_id,corpo) values(${quem},${ev},${t.json(guarda)}) on conflict do nothing returning 1`; if (n.length) await enfileira(t, 'webhook', { provedor: quem, evento: ev }, `webhook:${quem}:${ev}`); }); return new Response('ok');
}
