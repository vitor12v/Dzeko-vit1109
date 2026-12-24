/** Google Analytics: só existe com GA4_ID no servidor e só liga depois do "aceitar". Nenhum dado pessoal sai: nem busca, nem número de pedido, nem e-mail. */
export type Evento = { n: string; d?: Record<string, unknown>; uma?: string };
type W = Window & { dataLayer?: unknown[]; lojaEventos?: Evento[]; [k: `ga-disable-${string}`]: boolean };
export function medicao(id: string) {
  const w = window as unknown as W, fila = w.lojaEventos ??= []; if (!id) { fila.length = 0; return () => {}; } let ligado = false;
  const aceitou = () => /(?:^|; )medicao=sim/.test(document.cookie), fora = /^\/(painel|admin|conta|entrar|cadastro|codigo|esqueci|nova-senha|teste)/, caminho = () => location.pathname.replace(/^\/pedidos\/.*/, '/pedidos/pedido');
  const tag = (..._: unknown[]) => { void _; }, gtag: typeof tag = function () { (w.dataLayer ??= []).push(arguments); };
  const liga = () => { if (fora.test(location.pathname)) return; w[`ga-disable-${id}`] = !aceitou(); if (!aceitou()) { for (const c of document.cookie.split('; ')) if (/^_ga/.test(c)) document.cookie = `${c.split('=')[0]}=; path=/; max-age=0`; return; }
    if (!ligado) { ligado = true; const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id; document.head.append(s); gtag('js', new Date()); gtag('config', id, { page_location: location.origin + caminho(), page_title: /^\/pedidos/.test(location.pathname) ? 'Pedido' : document.title, page_referrer: document.referrer.startsWith(location.origin) ? '' : document.referrer.split('?')[0], allow_google_signals: false, allow_ad_personalization_signals: false }); }
    for (const e of fila.splice(0)) { if (e.uma) { try { if (localStorage.getItem('ev:' + e.uma)) continue; localStorage.setItem('ev:' + e.uma, '1'); } catch { continue; } } gtag('event', e.n, e.d ?? {}); } };
  addEventListener('loja:evento', liga); addEventListener('loja:cookies', liga); liga(); return () => { removeEventListener('loja:evento', liga); removeEventListener('loja:cookies', liga); };
}
export const evento = (e: Evento) => { const w = window as unknown as W; (w.lojaEventos ??= []).push(e); dispatchEvent(new Event('loja:evento')); };
