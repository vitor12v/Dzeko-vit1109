'use client';
import { useActionState, useEffect, useRef, useState, startTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { Estado } from '@/lib/acao';
type Acao = (e: Estado, f: FormData) => Promise<Estado>;
export function Formulario({ acao, children, botao, classe = '', estilo = 'bt', limpa, desligado, valor, pergunta }: { acao: Acao; children?: ReactNode; botao: ReactNode; classe?: string; estilo?: string; limpa?: boolean; desligado?: boolean; valor?: [string, string]; pergunta?: string }) {
  const [e, f, p] = useActionState(acao, {}), r = useRef<HTMLFormElement>(null), [certeza, sc] = useState(false);
  useEffect(() => { if (limpa && e.ok !== undefined) r.current?.reset(); if (e.erro || e.ok !== undefined) sc(false); }, [e, limpa]);
  return <form ref={r} action={f} className={classe} onSubmit={ev => { ev.preventDefault(); if (pergunta && !certeza) return sc(true); const d = new FormData(ev.currentTarget, (ev.nativeEvent as SubmitEvent).submitter); startTransition(() => f(d)); }}>
    {children}{e.erro && <p className="er" role="alert">{e.erro}</p>}{e.ok && <p className="su" role="status">{e.ok}</p>}{certeza && <p className="info a" role="alert">{pergunta}</p>}
    <button className={estilo} disabled={p || desligado} name={valor?.[0]} value={valor?.[1]}>{p ? 'Um momento…' : certeza ? 'Confirmar' : botao}</button></form>;
}
export function Busca({ q }: { q: string }) {
  const [v, sv] = useState(q), [s, ss] = useState<{ id: string; titulo: string }[]>([]), cx = useRef<HTMLFormElement>(null);
  useEffect(() => { if (v.trim().length < 2 || v === q) return ss([]); const c = new AbortController(), t = setTimeout(() => fetch('/api/sugestoes?q=' + encodeURIComponent(v), { signal: c.signal }).then(r => r.ok ? r.json() : []).then(ss).catch(() => {}), 180); return () => { clearTimeout(t); c.abort(); }; }, [v, q]);
  return <form action="/busca" className="busca" role="search" ref={cx} onKeyDown={e => e.key === 'Escape' && ss([])} onBlur={e => { if (!cx.current?.contains(e.relatedTarget as Node)) ss([]); }}>
    <input type="search" name="q" value={v} onChange={e => sv(e.target.value)} placeholder="O que você está procurando?" aria-label="Buscar produtos" autoComplete="off" maxLength={100} /><button aria-label="Buscar"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg></button>
    {s.length > 0 && <div className="sug">{s.map(x => <a key={x.id} href={'/produto/' + x.id}>{x.titulo}</a>)}</div>}</form>;
}
export function Galeria({ m, titulo }: { m: { chave: string; tipo: string }[]; titulo: string }) {
  const [i, si] = useState(0), a = m[i]; if (!a) return <div className="ft">Sem foto</div>;
  return <div className={m.length > 1 ? 'gal' : ''}>{m.length > 1 && <div className="mi">{m.map((x, k) => <button key={x.chave} type="button" aria-pressed={k === i} aria-label={`${x.tipo === 'video' ? 'Vídeo' : 'Foto'} ${k + 1}`} onClick={() => si(k)}><span className="ft">{x.tipo === 'video' ? 'Vídeo' : <img src={'/midia/' + x.chave.replace('.webp', '-p.webp')} alt="" />}</span></button>)}</div>}
    <div className="ft">{a.tipo === 'video' ? <video src={'/midia/' + a.chave} controls playsInline /> : <img src={'/midia/' + a.chave} alt={titulo} fetchPriority="high" />}</div></div>;
}
type V = { id: string; nome: string; preco: number; de: number | null; disponivel: number };
const R = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export function Escolha({ vars, comprar, pix, parcelas, ativo }: { vars: V[]; comprar: Acao; pix: number; parcelas: number; ativo: boolean }) {
  const [id, si] = useState((vars.find(v => v.disponivel > 0) ?? vars[0])?.id), v = vars.find(x => x.id === id); if (!v) return null; const ha = ativo && v.disponivel > 0;
  return <><div>{v.de && <p><span className="de">{R(v.de)}</span> <span className="off">{Math.round((1 - v.preco / v.de) * 100)}% menos</span></p>}<p className="pr g">{R(v.preco)}</p><p>até {parcelas}x de {R(Math.ceil(v.preco / parcelas))} sem juros</p>{pix > 0 && <p className="ok">{R(v.preco - Math.floor(v.preco * pix / 10000))} no Pix</p>}</div>
    {vars.length > 1 && <fieldset className="vs"><legend>Escolha a opção</legend>{vars.map(x => <label key={x.id}><input type="radio" name="escolha" checked={x.id === id} disabled={!x.disponivel} onChange={() => si(x.id)} /><span>{x.nome}</span></label>)}</fieldset>}
    <p className={ha && v.disponivel > 3 ? 'mut' : 'bad'}>{!ativo ? 'Anúncio pausado' : !v.disponivel ? 'Esgotado' : v.disponivel === 1 ? 'Última unidade' : v.disponivel <= 3 ? `Restam ${v.disponivel}` : `${v.disponivel} em estoque`}</p>
    <div className="pilha" style={{ gap: 10 }}>{([['ja', 'Comprar agora', 'bt t'], ['sacola', 'Pôr no carrinho', 'bt s t']] as const).map(([ir, t, c]) => <Formulario key={ir + id} acao={comprar} botao={t} estilo={c} desligado={!ha}><input type="hidden" name="variacao" value={v.id} /><input type="hidden" name="qtd" value="1" /><input type="hidden" name="ir" value={ir} /></Formulario>)}</div></>;
}
export function Variacoes({ ini }: { ini: { id: string; nome: string; preco: string; promo: string; estoque: string }[] }) {
  const [l, sl] = useState(ini.map((x, k) => ({ ...x, k }))), n = useRef(ini.length);
  return <div className="pilha">{l.map((x, i) => <div className="va" key={x.k}><input type="hidden" name="v_id[]" value={x.id} /><input type="hidden" name="v_antes[]" value={x.id ? x.estoque : ''} /><label className="cp">Opção<input name="v_nome[]" defaultValue={x.nome} placeholder={l.length > 1 ? 'Ex.: Preto, 42' : 'Vazio se for única'} maxLength={60} required={l.length > 1} /></label><label className="cp">Preço<input name="v_preco[]" defaultValue={x.preco} placeholder="149,90" inputMode="decimal" required /></label><label className="cp">Promoção<input name="v_promo[]" defaultValue={x.promo} inputMode="decimal" /></label><label className="cp">Estoque<input name="v_estoque[]" defaultValue={x.estoque} inputMode="numeric" required /></label>{l.length > 1 && <button type="button" className="lk" aria-label={`Tirar opção ${i + 1}`} onClick={() => sl(l.filter(y => y.k !== x.k))}>Tirar</button>}</div>)}
    {l.length < 50 && <div><button type="button" className="bt s p" onClick={e => { const ps = e.currentTarget.form!.querySelectorAll<HTMLInputElement>('[name="v_preco[]"]'), pr = ps[ps.length - 1]?.value ?? ''; sl([...l, { id: '', nome: '', preco: pr, promo: '', estoque: '', k: n.current++ }]); }}>Adicionar cor, tamanho ou voltagem</button></div>}</div>;
}
export function Imprimir() { return <button type="button" className="bt np" onClick={() => print()}>Imprimir</button>; }
export function Compartilhar() { const [o, so] = useState(false); return <button type="button" className="lk" onClick={async () => { const u = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: document.title, url: u }); else { await navigator.clipboard.writeText(u); so(true); } } catch { /* a pessoa desistiu */ } }}>{o ? 'Link copiado' : 'Compartilhar'}</button>; }
export function Copiar({ texto, t }: { texto: string; t: string }) { const [o, so] = useState(''); return <button type="button" className="bt s" onClick={() => navigator.clipboard.writeText(texto).then(() => so('Copiado'), () => so('Selecione o texto e copie'))}>{o || t}</button>; }
/** Atualiza sozinho enquanto o pedido espera um aviso de fora. */
export function Atualiza() { const r = useRouter(); useEffect(() => { const t = setInterval(() => { if (!document.hidden) r.refresh(); }, 8000); return () => clearInterval(t); }, [r]); return null; }
