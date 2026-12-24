/** CPF ou CNPJ só com números, conferindo os dígitos. */
export function documentoValido(d: string) {
  if (!/^(\d{11}|\d{14})$/.test(d) || /^(\d)\1+$/.test(d)) return false; const cnpj = d.length === 14, n = d.length - 2;
  const dv = (ate: number) => { let s = 0, p = 2; for (let i = ate - 1; i >= 0; i--) { s += +d[i] * p; p = cnpj && p === 9 ? 2 : p + 1; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dv(n) === +d[n] && dv(n + 1) === +d[n + 1];
}
export const mostraTelefone = (t: string) => t.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
export const mostraDocumento = (d: string) => d.length === 14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
