import { env, TESTE } from '@/lib/base'; import { robots } from '@/lib/seo'; export const dynamic = 'force-dynamic';
export const GET = () => new Response(robots(env.url, TESTE), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
