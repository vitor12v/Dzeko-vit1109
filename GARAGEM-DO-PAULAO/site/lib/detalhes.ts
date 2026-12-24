/** Detalhes de interação da loja: navbar, rolagem, carrinho lateral, avisos e saída do pagamento. Sem biblioteca.
 *  O site chama por componentes/detalhes.tsx; a prévia leva esta função inteira para dentro do arquivo dela. */
export type Resumo = { itens: { titulo: string; variacao: string; foto: string | null; total: number; q: number }[]; total: number };
export function detalhes(o: { carrinho(): Promise<Resumo>; foto(chave: string): string; ligaAoZap?(): void }) {
  const h = document.documentElement, $ = (s: string) => document.querySelector<HTMLElement>(s), calmo = matchMedia('(prefers-reduced-motion: reduce)'), mouse = matchMedia('(hover: hover) and (pointer: fine)'), fim = new AbortController(), ouve = (alvo: EventTarget, t: string, f: (e: any) => void, m: AddEventListenerOptions = {}) => alvo.addEventListener(t, f, { signal: fim.signal, ...m });
  const cria = (tag: string, props: Record<string, string> = {}, ...dentro: (Node | string)[]) => { const e = document.createElement(tag); for (const k in props) e.setAttribute(k, props[k]); e.append(...dentro); return e; }, reais = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  // ── Navbar: some ao descer, volta ao subir. Fica parada onde se paga ou se separa pedido ([data-fixa]). ──
  let y = scrollY, anda = 0, espera: ReturnType<typeof setTimeout>;
  const rolou = () => {
    const n = Math.max(0, Math.min(scrollY, h.scrollHeight - innerHeight)), d = n - y; y = n; if (d * anda < 0) anda = 0; anda += d;
    if (n < 160 || $('[data-fixa]')) { h.classList.remove('desce'); anda = 0; } else if (anda > 24) h.classList.add('desce'); else if (anda < -12) h.classList.remove('desce');
    const b = $('.compra form .bt')?.getBoundingClientRect(); h.classList.toggle('vecompra', !!b && b.top < innerHeight - 130 && b.bottom > 0);   // a barra de compra do celular só aparece quando o botão da página não está à vista
    // Barra de rolagem: aparece ao rolar, some parada.
    h.classList.remove('quieta'); clearTimeout(espera); espera = setTimeout(() => h.classList.add('quieta'), 1200);
  };
  ouve(window, 'scroll', rolou, { passive: true }); ouve(document, 'mousemove', e => { if (e.clientX > h.clientWidth - 28) rolou(); }, { passive: true }); rolou();
  // ── Inércia leve, só na roda do mouse e só na vitrine ([data-suave]). Touchpad e celular já têm a deles. ──
  let alvo: number | null = null, pos = 0, antes = 0;
  const passo = (t: number) => { if (alvo === null) return; const dt = Math.min(48, t - antes || 16); antes = t; pos += (alvo - pos) * (1 - Math.pow(0.82, dt / 16)); if (Math.abs(alvo - pos) < 0.6) { pos = alvo; alvo = null; } scrollTo({ top: pos, behavior: 'instant' }); if (alvo !== null) requestAnimationFrame(passo); }, larga = () => { alvo = null; };
  const rolaDentro = (e: Element | null) => { for (; e && e !== document.body && e !== h; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY) || e.tagName === 'DIALOG' || e.tagName === 'SELECT' || e.tagName === 'TEXTAREA') return true; return false; };
  ouve(window, 'wheel', (e: WheelEvent) => {
    const roda = e.deltaMode === 1 || Math.abs(e.deltaY) >= 100 && Number.isInteger(e.deltaY);
    if (e.defaultPrevented || e.ctrlKey || e.shiftKey || e.deltaX || !roda || calmo.matches || !mouse.matches || !$('[data-suave]') || rolaDentro(e.target as Element)) return larga();
    e.preventDefault(); const max = h.scrollHeight - innerHeight, parado = alvo === null; if (parado) { pos = scrollY; antes = 0; } alvo = Math.max(0, Math.min(max, (alvo ?? pos) + e.deltaY * (e.deltaMode === 1 ? 34 : 1))); if (parado) requestAnimationFrame(passo);
  }, { passive: false });
  for (const t of ['keydown', 'pointerdown', 'touchstart']) ouve(window, t, larga, { passive: true });
  // ── Erro junto do campo, em português, com o foco no primeiro ──
  let conta = 0; const limpa = (c: Element) => { c.removeAttribute('aria-invalid'); const d = c.getAttribute('aria-describedby'); if (d) { document.getElementById(d)?.remove(); c.removeAttribute('aria-describedby'); } };
  const erra = (c: HTMLInputElement, t: string, foco: boolean) => { limpa(c); const i = 'erro-campo-' + ++conta, m = cria('small', { class: 'ec', id: i, 'data-det': '' }, t), l = c.closest('label'); if (l?.classList.contains('mk')) l.after(m); else if (l) l.append(m); else c.after(m); c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', i); if (foco) { c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'center', behavior: 'instant' }); } };
  const motivo = (c: HTMLInputElement) => { const v = c.validity; return v.valueMissing ? c.type === 'checkbox' ? 'Marque para continuar.' : c.tagName === 'SELECT' || c.type === 'radio' ? 'Escolha uma opção.' : c.type === 'file' ? 'Escolha um arquivo.' : 'Preencha este campo.' : v.typeMismatch ? 'Digite um e-mail como nome@exemplo.com.' : v.tooShort ? `Use pelo menos ${c.minLength} caracteres.` : v.rangeOverflow ? `O máximo é ${c.max}.` : v.rangeUnderflow ? `O mínimo é ${c.min}.` : v.badInput ? 'Use só números.' : 'Confira este campo.'; };
  let primeiro = true; ouve(document, 'invalid', e => { e.preventDefault(); erra(e.target, motivo(e.target), primeiro); if (primeiro) { primeiro = false; setTimeout(() => { primeiro = true; }); } }, { capture: true });
  ouve(document, 'input', e => limpa(e.target), { capture: true });
  ouve(window, 'loja:erro', (e: CustomEvent<{ form: HTMLFormElement; campo: string; texto: string }>) => { const c = [...e.detail.form.elements].find(x => (x as HTMLInputElement).name === e.detail.campo && (x as HTMLInputElement).type !== 'hidden') as HTMLInputElement | undefined; if (c) { e.preventDefault(); erra(c, e.detail.texto, true); } });
  // ── Formulário que troca de página: o botão mostra que está trabalhando e não vai duas vezes ──
  const volta: (() => void)[] = []; ouve(window, 'submit', (e: SubmitEvent) => { if (e.defaultPrevented) return; const f = e.target as HTMLFormElement, b = (e.submitter ?? f.querySelector('button')) as HTMLButtonElement | null; if (!b) return; if (b.classList.contains('vai')) return e.preventDefault(); const t = b.textContent ?? '', svg = b.querySelector('svg'); b.classList.add('vai'); b.setAttribute('aria-busy', 'true'); if (!svg) b.textContent = f.dataset.espera ?? 'Um momento…'; volta.push(() => { b.classList.remove('vai'); b.removeAttribute('aria-busy'); if (!svg) b.textContent = t; }); });
  ouve(window, 'pageshow', e => { if (e.persisted) volta.splice(0).forEach(f => f()); });
  // ── Cookies: a medição só liga com "aceitar", e a escolha pode ser mudada na página de privacidade ──
  let escolha = ''; try { escolha = /(?:^|; )medicao=(sim|nao)/.exec(document.cookie)?.[1] ?? ''; } catch { /* visualizador sem cookies */ }
  const guarda = (v: string) => { escolha = v; try { document.cookie = `medicao=${v}; path=/; max-age=15552000; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`; } catch { /* visualizador sem cookies */ } $('.cookies')?.remove(); dispatchEvent(new Event('loja:cookies')); };
  const perguntaCookies = () => { if ($('.cookies')) return; const s = cria('section', { class: 'cookies', 'aria-label': 'Aviso de cookies', 'data-det': '' }, cria('p', {}, 'Usamos cookies necessários para o login, o carrinho e o CEP. Se você aceitar, também medimos as visitas para melhorar a loja. ', cria('a', { href: '/ajuda/privacidade' }, 'Saiba mais'))), l = cria('div', { class: 'linha' }); for (const [t, v] of [['Só os necessários', 'nao'], ['Aceitar medição', 'sim']]) { const b = cria('button', { type: 'button', class: 'bt s p' }, t); b.addEventListener('click', () => guarda(v)); l.append(b); } s.append(l); document.body.append(s); };
  if (!escolha) perguntaCookies();
  // ── Janelas ──
  const janela = (classe: string, nome: string, ...dentro: (Node | string)[]) => { const d = cria('dialog', { class: classe, 'aria-label': nome, 'data-det': '' }, ...dentro) as HTMLDialogElement; d.addEventListener('click', e => { const t = e.target as HTMLElement; if (t === d || t.closest('a,[data-fecha]')) d.close(); }); d.addEventListener('close', () => setTimeout(() => d.remove(), 300)); document.body.append(d); d.showModal(); return d; };
  const aviso = $('#aviso-det') ?? cria('div', { id: 'aviso-det', class: 'toast', role: 'status', 'data-det': '' }); document.body.append(aviso); let some: ReturnType<typeof setTimeout>;
  ouve(window, 'loja:aviso', (e: CustomEvent<string>) => { aviso.replaceChildren(cria('span', {}, e.detail), cria('a', { href: '/carrinho', 'data-gaveta': '' }, 'Ver carrinho')); aviso.classList.add('ve'); clearTimeout(some); some = setTimeout(() => aviso.classList.remove('ve'), 6000); });
  let abrindo = false;
  const gaveta = async (para: string) => {
    if (abrindo || $('dialog.gaveta[open]')) return; abrindo = true; try {
      const { itens, total } = await o.carrinho(), topo = cria('div', { class: 'tit' }, cria('h2', {}, 'Carrinho'), cria('button', { type: 'button', class: 'lk', 'data-fecha': '' }, 'Fechar'));
      const lista = cria('ul', {}, ...itens.map(i => { const f = cria('span', { class: 'ft' }); if (i.foto) f.append(cria('img', { src: o.foto(i.foto), alt: '', width: '64', height: '64' })); else f.append('Sem foto'); return cria('li', {}, f, cria('p', {}, cria('b', {}, i.titulo), cria('span', { class: 'mut' }, `${i.variacao ? i.variacao + ' · ' : ''}${i.q} un.`)), cria('b', {}, reais(i.total))); }));
      aviso.classList.remove('ve'); janela('gaveta', 'Carrinho', topo, ...(itens.length ? [lista, cria('div', { class: 'pilha' }, cria('p', { class: 'tit' }, cria('span', {}, 'Produtos'), cria('b', { class: 'pr' }, reais(total))), cria('p', { class: 'mut' }, 'A entrega entra no próximo passo.'), cria('a', { class: 'bt t', href: '/comprar' }, 'Fechar compra'), cria('a', { class: 'bt s t', href: '/carrinho' }, 'Ver carrinho e mudar quantidades'))] : [cria('p', {}, 'Seu carrinho está vazio. O que você escolher aparece aqui.'), cria('a', { class: 'bt', href: '/busca' }, 'Ver produtos')]));
    } catch { location.href = para; } finally { abrindo = false; }
  };
  ouve(document, 'click', (e: MouseEvent) => {
    const t = e.target as HTMLElement, a = t.closest('a'), normal = !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey, para = () => { e.preventDefault(); e.stopPropagation(); };
    if (a && normal) {
      const sai = $('[data-saida]')?.dataset.saida;
      if (a.matches('.logo') && sai) { para(); janela('saida', 'Sair do pagamento', cria('h2', {}, 'Sair do pagamento?'), cria('p', {}, sai), cria('div', { class: 'linha' }, cria('button', { type: 'button', class: 'bt', 'data-fecha': '' }, 'Continuar aqui'), cria('a', { class: 'bt s', href: '/' }, 'Ir para o início'))); return; }
      if (a.matches('[data-gaveta]') && !$('[data-fixa],[data-carrinho]')) { para(); void gaveta('/carrinho'); return; }
      if (a.matches('[data-buscar]')) { para(); h.classList.remove('desce'); const c = $('header .busca input') as HTMLInputElement | null; c?.focus({ preventScroll: true }); c?.select(); return; }
    }
    const zap = t.closest<HTMLAnchorElement>('a[data-zap]'); if (zap) { const s = $('[data-zapsobre]')?.dataset.zapsobre, u = new URL(zap.href); u.searchParams.set('text', s ? `Olá, Paulão! ${s}` : 'Olá, Paulão! Vim pelo site.'); zap.href = u.href; o.ligaAoZap?.(); }
    if (t.closest('[data-cookies]')) { perguntaCookies(); $('.cookies button')?.focus(); }
    const z = t.closest<HTMLElement>('[data-zoom]'); if (z) { const i = z.querySelector('img')!; janela('zoom', 'Foto ampliada', cria('img', { src: z.dataset.zoom || i.src, alt: i.alt }), cria('button', { type: 'button', class: 'bt s p', 'data-fecha': '' }, 'Fechar')); }
    const b = t.closest<HTMLElement>('[data-abre]'); if (b) b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
  }, { capture: true });
  return () => { fim.abort(); larga(); clearTimeout(espera); clearTimeout(some); aviso.remove(); $('.cookies')?.remove(); h.classList.remove('desce', 'quieta'); };
}
