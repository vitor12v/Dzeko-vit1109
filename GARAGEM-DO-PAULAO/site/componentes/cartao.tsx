'use client';
import { useEffect, useRef, useState } from 'react';
import type { Estado } from '@/lib/acao';
type MP = new (chave: string, o: object) => { bricks(): { create(tipo: string, onde: string, o: object): Promise<{ unmount(): void }> } };
/** Formulário de cartão do Mercado Pago. Daqui sai só um token de uso único. */
export function CartaoMP({ acao, chave, pedido, valor, parcelas }: { acao: (e: Estado, f: FormData) => Promise<Estado>; chave: string; pedido: string; valor: number; parcelas: number }) {
  const [erro, se] = useState(''), [pronto, sp] = useState(false), ligado = useRef(false);
  useEffect(() => {
    if (ligado.current) return; ligado.current = true; let campo: { unmount(): void } | undefined; const falhou = () => se('O formulário do Mercado Pago não abriu. Recarregue a página ou cancele e escolha Pix.');
    const s = document.createElement('script'); s.src = 'https://sdk.mercadopago.com/js/v2'; s.onerror = falhou;
    s.onload = async () => { try { const M = (window as unknown as { MercadoPago: MP }).MercadoPago; campo = await new M(chave, { locale: 'pt-BR' }).bricks().create('cardPayment', 'cartao-mp', {
      initialization: { amount: valor }, customization: { visual: { hideFormTitle: true, style: { theme: 'default', customVariables: { baseColor: '#0f4c81' } } }, paymentMethods: { minInstallments: parcelas, maxInstallments: parcelas } },
      callbacks: { onReady: () => sp(true), onError: (e: { type?: string }) => { if (e?.type === 'critical') falhou(); },
        onSubmit: async (d: { token: string; payment_method_id: string }, mais?: { paymentTypeId?: string }) => { se(''); const f = new FormData(); f.set('pedido', pedido); f.set('token', d.token); f.set('bandeira', d.payment_method_id); f.set('tipo', mais?.paymentTypeId ?? 'credit_card'); const r = await acao({}, f).catch(() => ({ erro: 'A conexão caiu. Confira o pedido antes de tentar de novo.' } as Estado)); if (r.erro) { se(r.erro); throw new Error(r.erro); } location.href = '/pedidos/' + pedido; } } }); } catch { falhou(); } };
    document.head.append(s); return () => campo?.unmount();
  }, [acao, chave, pedido, valor, parcelas]);
  return <>{erro && <p className="er" role="alert">{erro}</p>}{!pronto && !erro && <p className="mut">Abrindo o formulário…</p>}<div id="cartao-mp" /></>;
}
