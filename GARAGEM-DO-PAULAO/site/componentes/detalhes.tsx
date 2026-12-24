'use client';
import { useEffect } from 'react'; import { usePathname } from 'next/navigation'; import { detalhes } from '@/lib/detalhes'; import { evento, medicao, type Evento } from '@/lib/medicao'; import { Icone } from './icone';
export function Detalhes({ ga }: { ga: string }) {
  useEffect(() => detalhes({ carrinho: async () => { const r = await fetch('/api/carrinho'); if (!r.ok) throw new Error(String(r.status)); return r.json(); }, foto: k => '/midia/' + k, ligaAoZap: () => evento({ n: 'contato_whatsapp' }) }), []);
  useEffect(() => medicao(ga), [ga]); return null;
}
/** Registra um acontecimento da compra, se a medição estiver ligada e aceita. */
export function Registra({ n, d, uma }: Evento) { const t = JSON.stringify(d ?? {}); useEffect(() => evento({ n, d: JSON.parse(t), uma }), [n, t, uma]); return null; }
/** Barra fixa do celular: início, busca, carrinho e conta sempre à mão. */
export function Barra({ n, conta }: { n: number; conta: string }) {
  const p = usePathname(), a = (h: string) => p === h ? 'page' as const : undefined;
  return <nav className="barra" aria-label="Atalhos"><a href="/" aria-current={a('/')}><Icone n="inicio" />Início</a><a href="/busca" data-buscar="" aria-current={a('/busca')}><Icone n="lupa" />Buscar</a><a href="/carrinho" data-gaveta="" aria-current={a('/carrinho')}><Icone n="sacola" />Carrinho{n > 0 && <span className="qt" aria-label={`${n} itens`}>{n}</span>}</a><a href={conta} aria-current={a(conta)}><Icone n="conta" />Conta</a></nav>;
}
