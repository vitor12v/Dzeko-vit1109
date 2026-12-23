import { enfileira, Falha, sql } from '@/lib/base'; import { limitar } from '@/lib/limite'; import { confereAssinatura } from '@/lib/provedores';
export async function POST(r: Request, { params }: { params: Promise<{ rota: string }> }) {
  const { rota } = await params; if (!['pagamento', 'frete'].includes(rota)) return new Response(null, { status: 404 }); const id = new URL(r.url).searchParams.get('data.id') ?? '';
  // A assinatura vem primeiro: quem não assina não faz o servidor ler nem guardar o corpo.
  const recusa = async (motivo: string) => { try { await limitar('webhook-ruim', 60, 60); await sql`insert into webhook_rejeitado(provedor,motivo) values(${rota},${motivo})`; } catch (e) { if (!(e instanceof Falha)) throw e; } return new Response(null, { status: 401 }); };
  const ruim = confereAssinatura(r.headers, id); if (ruim) return recusa(ruim); if (!(+(r.headers.get('content-length') ?? 1e9) <= 65536)) return new Response(null, { status: 413 });
  let c: any; try { c = await r.json(); } catch { c = null; } if (c?.data?.id !== id) return recusa('corpo inválido');
  const ev = r.headers.get('x-request-id')!; await sql.begin(async t => { const n = await t`insert into webhook_evento(provedor,evento_id,corpo) values(${rota},${ev},${t.json(c)}) on conflict do nothing returning 1`; if (n.length) await enfileira(t, 'webhook', { provedor: rota, evento: ev }, `webhook:${rota}:${ev}`); }); return new Response('ok');
}
