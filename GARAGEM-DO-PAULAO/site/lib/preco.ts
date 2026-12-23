// Conta pura, sem banco: é a única que decide quanto custa.
export type Cupom = { percentual: number | null; valor_fixo: number | null; desconto_maximo: number | null; pedido_minimo: number };
export function calcula(itens: { preco: number; qtd: number }[], cupom: Cupom | null, pixBp: number, frete: number) {
  const subtotal = itens.reduce((s, i) => s + i.preco * i.qtd, 0);
  let dc = 0;
  if (cupom && subtotal >= cupom.pedido_minimo) dc = Math.max(0, Math.min(cupom.percentual ? Math.floor(subtotal * cupom.percentual / 100) : cupom.valor_fixo ?? 0, cupom.desconto_maximo ?? Infinity, Math.floor(subtotal * .9)));
  const pix = Math.floor((subtotal - dc) * Math.min(Math.max(pixBp, 0), 3000) / 10000), desconto = dc + pix;
  return { subtotal, cupom: dc, pix, desconto, frete, total: subtotal - desconto + frete };
}
