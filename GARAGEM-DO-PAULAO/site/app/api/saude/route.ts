import { sql } from '@/lib/base'; export const dynamic = 'force-dynamic';
/** Para um vigia externo: 200 se site, banco e worker estão vivos; 503 se não. Sem detalhe para quem olha de fora. */
export async function GET() { let ok = false; try { ok = await Promise.race([sql`select em>now()-interval '1 minute' v from pulso`.then(r => !!r[0]?.v), new Promise<boolean>(r => setTimeout(r, 3000, false))]); } catch { /* banco fora */ } return Response.json({ ok }, { status: ok ? 200 : 503, headers: { 'cache-control': 'no-store' } }); }
